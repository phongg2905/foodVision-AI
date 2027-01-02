"""Post-hoc confidence calibration (Identity, Temperature Scaling, Platt Scaling) & ECE (`TP 01`, `MATH-01`)."""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
import json
import logging
import math
import os
from pathlib import Path

import numpy as np

from .exceptions import DetectorConfigurationError
from .models import ConfidenceCalibrator

logger = logging.getLogger(__name__)
_DEFAULT_ARTIFACT_JSON = (
    Path(__file__).resolve().parents[3] / "configs" / "yolo_model_artifact.json"
)


# ==============================================================================
# THUẬT TOÁN: Hiệu chỉnh xác suất hậu nghiệm (Post-hoc Probability Calibration)
# - Cơ sở khoa học (Guo et al., ICML 2017; Platt, 1999):
#   Điểm tự tin thô s ∈ [0, 1] từ đầu ra mạng YOLO thường quá tự tin (overconfident)
#   và không phản ánh xác suất đúng thực nghiệm P(Ŷ = Y | S = s).
#   1. Biến đổi sang miền logit ổn định số học với biên kẹp ε = 1e-6:
#          z = ln(s' / (1 - s')),   với s' = clip(s, ε, 1 - ε)
#   2. Temperature Scaling:  p̂ = σ(z / T) = 1 / (1 + exp(-z / T)),  T > 0
#   3. Platt Logistic Scaling: p̂ = σ(a * z + b), hỗ trợ tham số riêng từng lớp (a_c, b_c)
#   4. IdentityCalibrator: giữ nguyên s nhưng đánh dấu `is_calibrated = False` để
#      tầng gọi phân biệt rõ điểm thô chưa hiệu chỉnh với xác suất đã hiệu chỉnh.
# - Độ phức tạp: Time O(1) mỗi hộp dự đoán, Space O(K) cho bảng tham số theo lớp.
# ==============================================================================
def _clamp_unit_probability(value: float) -> float:
    if not math.isfinite(value):
        raise ValueError("Confidence value must be finite")
    return min(1.0, max(0.0, float(value)))


def _prob_to_logit(prob: float, eps: float = 1e-6) -> float:
    clamped = min(1.0 - eps, max(eps, _clamp_unit_probability(prob)))
    return math.log(clamped / (1.0 - clamped))


def _sigmoid(logit: float) -> float:
    if logit >= 0.0:
        exp_neg = math.exp(-logit)
        return 1.0 / (1.0 + exp_neg)
    exp_pos = math.exp(logit)
    return exp_pos / (1.0 + exp_pos)


# THUẬT TOÁN: Biến đổi Vector hóa Xác suất <-> Logit & Sigmoid ổn định số học (SIMD/NumPy)
# Cơ chế: Kẹp xác suất vào [eps, 1 - eps] và dùng logaddexp(0, -z) để triệt tiêu tràn số mũ.
# Độ phức tạp: Time O(N), Space O(N) với mảng liên tục float64.
def probs_to_logits_vec(probs: np.ndarray, eps: float = 1e-6) -> np.ndarray:
    """Convert a 1D probability array in [0, 1] to logits in C/SIMD without Python loops."""
    p = np.clip(np.asarray(probs, dtype=np.float64), eps, 1.0 - eps)
    return np.log(p / (1.0 - p))


def sigmoid_vec(logits: np.ndarray) -> np.ndarray:
    """Numerically stable vectorized logistic sigmoid."""
    z = np.asarray(logits, dtype=np.float64)
    return np.exp(-np.logaddexp(0.0, -z))


# THUẬT TOÁN: Tính Hàm Mất mát Log-Likelihood Âm Nhị phân Vector hóa (Binary NLL)
# Cơ chế: NLL(z, y) = mean(log(1 + exp(z)) - y * z) tính trực tiếp bằng np.logaddexp(0.0, z).
# Độ phức tạp: Time O(N), Space O(N).
def compute_binary_nll_vec(probs: np.ndarray, labels: np.ndarray, eps: float = 1e-6) -> float:
    """Compute binary negative log-likelihood on predicted confidences vs {0, 1} match labels."""
    if probs.size == 0:
        return 0.0
    z = probs_to_logits_vec(probs, eps=eps)
    y = np.asarray(labels, dtype=np.float64)
    losses = np.logaddexp(0.0, z) - (y * z)
    return float(np.mean(losses))


# THUẬT TOÁN: Sai số Hiệu chỉnh Kỳ vọng Vector hóa (Expected Calibration Error — ECE, Guo et al. 2017)
# Cơ chế: Chia miền [0, 1] thành M ngăn đều (mặc định M = 15), gom nhóm bằng np.bincount O(N)
#         thay cho vòng lặp Python: ECE = sum_{m=1..M} (|B_m| / N) * |acc(B_m) - conf(B_m)|.
# Độ phức tạp: Time O(N + M), Space O(M).
def compute_ece_vec(
    probs: np.ndarray,
    labels: np.ndarray,
    num_bins: int = 15,
) -> float:
    """Compute Expected Calibration Error (ECE) in O(N) using vectorized bincount."""
    p = np.clip(np.asarray(probs, dtype=np.float64), 0.0, 1.0)
    y = np.asarray(labels, dtype=np.float64)
    n = p.size
    if n == 0 or num_bins <= 0:
        return 0.0
    bin_idx = np.minimum((p * num_bins).astype(np.int32), num_bins - 1)
    counts = np.bincount(bin_idx, minlength=num_bins).astype(np.float64)
    sum_conf = np.bincount(bin_idx, weights=p, minlength=num_bins)
    sum_acc = np.bincount(bin_idx, weights=y, minlength=num_bins)
    non_empty = counts > 0.0
    if not np.any(non_empty):
        return 0.0
    gap = np.abs((sum_acc[non_empty] / counts[non_empty]) - (sum_conf[non_empty] / counts[non_empty]))
    return float(np.sum((counts[non_empty] / float(n)) * gap))


# THUẬT TOÁN: Tính Điểm Brier Nhị phân Vector hóa (Brier Score = MSE của xác suất dự báo)
# Độ phức tạp: Time O(N), Space O(N).
def compute_brier_score_vec(probs: np.ndarray, labels: np.ndarray) -> float:
    """Compute binary Brier score mean((p - y)^2) in O(N)."""
    if probs.size == 0:
        return 0.0
    p = np.clip(np.asarray(probs, dtype=np.float64), 0.0, 1.0)
    y = np.asarray(labels, dtype=np.float64)
    return float(np.mean((p - y) ** 2))


@dataclass(frozen=True, slots=True)
class CalibrationFitResult:
    """Summary of post-hoc calibration optimization strictly on `split='val'`."""

    method: str
    temperature: float
    platt_scale_a: float
    platt_shift_b: float
    val_samples: int
    val_positive_rate: float
    val_nll_before: float
    val_nll_after: float
    val_ece_before: float
    val_ece_after: float
    val_brier_before: float = 0.0
    val_brier_after: float = 0.0
    val_high_conf_fp_before_tau80: int = 0
    val_high_conf_fp_after_tau80: int = 0


# THUẬT TOÁN: Tối ưu Hiệu chuẩn Xác suất An toàn HITL (Safe Temperature Scaling & Cost-Sensitive Platt)
# Cơ chế:
#   1. Ràng buộc cứng an toàn HITL (ADR-013, tau = 0.80):
#        val_high_conf_fp_after_tau80 <= val_high_conf_fp_before_tau80
#      Ngăn hoàn toàn hiện tượng khuếch đại logit T < 1 làm nổ báo động giả vượt ngưỡng tự động chốt.
#   2. Temperature Scaling: nếu T* không ràng buộc làm tăng FP@tau, giới hạn T ∈ [1.0, 10.0]
#      (bảo toàn toán học σ(z/T) <= σ(z) với mọi s >= 0.5).
#   3. Cost-Sensitive Platt Scaling: tối ưu Binary NLL có trọng số phạt nặng w_fp ∈ [5..15] cho FP
#      gần/vượt ngưỡng HITL tau = 0.80 kết hợp rào cản mượt (hinge barrier), chọn tham số tốt nhất
#      trên tập `val` thỏa mãn bất biến an toàn FP (tuyệt đối không chạm `test`, `NFR-11`).
# Độ phức tạp: Time O(I_opt * N_val), Space O(N_val).
def fit_posthoc_calibration_on_val(
    val_confidences: np.ndarray,
    val_labels: np.ndarray,
    *,
    num_bins: int = 15,
    review_threshold: float = 0.80,
    fp_penalty_weight: float = 8.0,
    enforce_hitl_fp_safety: bool = True,
) -> CalibrationFitResult:
    """Fit HITL-safe Temperature Scaling T* and Cost-Sensitive Platt (a, b) strictly on `val`."""
    from scipy.optimize import minimize, minimize_scalar

    probs = np.clip(np.asarray(val_confidences, dtype=np.float64), 1e-6, 1.0 - 1e-6)
    labels = np.asarray(val_labels, dtype=np.float64)
    if probs.size == 0 or probs.size != labels.size:
        raise ValueError("val_confidences and val_labels must be non-empty 1D arrays of equal length")

    logits = probs_to_logits_vec(probs)
    tau = float(review_threshold)
    tau_logit = _prob_to_logit(tau)
    fp_mask = labels == 0.0

    nll_before = compute_binary_nll_vec(probs, labels)
    ece_before = compute_ece_vec(probs, labels, num_bins=num_bins)
    brier_before = compute_brier_score_vec(probs, labels)
    fp_before = int(np.sum((probs >= tau) & fp_mask))

    def _temp_nll(temp: float) -> float:
        scaled_z = logits / float(temp)
        return float(np.mean(np.logaddexp(0.0, scaled_z) - (labels * scaled_z)))

    opt_t_raw = minimize_scalar(_temp_nll, bounds=(0.05, 10.0), method="bounded")
    best_t = round(float(opt_t_raw.x), 6)
    cal_probs_t = sigmoid_vec(logits / best_t)
    fp_after_t = int(np.sum((cal_probs_t >= tau) & fp_mask))

    # Hard HITL safety guard: reject T < 1.0 whenever logit amplification increases FP@tau
    if enforce_hitl_fp_safety and fp_after_t > fp_before:
        opt_t_safe = minimize_scalar(_temp_nll, bounds=(1.0, 10.0), method="bounded")
        best_t = round(max(1.0, float(opt_t_safe.x)), 6)
        cal_probs_t = sigmoid_vec(logits / best_t)
        fp_after_t = int(np.sum((cal_probs_t >= tau) & fp_mask))

    nll_after_t = compute_binary_nll_vec(cal_probs_t, labels)
    ece_after_t = compute_ece_vec(cal_probs_t, labels, num_bins=num_bins)
    brier_after_t = compute_brier_score_vec(cal_probs_t, labels)

    # Cost-Sensitive Platt Scaling: sweep gentle-to-strong FP penalties strictly on `val`
    # Always includes unweighted proper-scoring NLL (w_fp=1.0, barrier=0) + tightest safe-shift
    # projection so probability calibration (ECE/NLL/Brier) improves without distorting posteriors.
    penalty_grid: list[tuple[float, float]] = [
        (1.0, 0.0),
        (1.0, 0.5),
        (1.5, 0.5),
        (2.0, 1.0),
        (3.0, 1.0),
        (5.0, 1.5),
        (float(fp_penalty_weight), 2.0),
        (10.0, 2.5),
    ]
    platt_candidates: list[tuple[float, float]] = [(1.0, 0.0)]

    for w_fp, barrier_scale in penalty_grid:
        sample_weights = np.where(fp_mask & (probs >= 0.60), w_fp, 1.0)
        w_sum = float(np.sum(sample_weights))

        def _cs_platt_loss(
            params: np.ndarray,
            *,
            _w: np.ndarray = sample_weights,
            _w_sum: float = w_sum,
            _b_scale: float = barrier_scale,
        ) -> float:
            a_val, b_val = float(params[0]), float(params[1])
            aff_z = (a_val * logits) + b_val
            nll_terms = np.logaddexp(0.0, aff_z) - (labels * aff_z)
            weighted_nll = float(np.sum(_w * nll_terms) / _w_sum)
            fp_barrier = 0.0
            if _b_scale > 0.0 and np.any(fp_mask):
                excess = np.maximum(0.0, aff_z[fp_mask] - tau_logit)
                fp_barrier = 0.25 * _b_scale * float(np.mean(excess * excess))
            reg = 1e-4 * (((a_val - 1.0) ** 2) + (b_val * b_val))
            return weighted_nll + fp_barrier + reg

        opt_p = minimize(
            _cs_platt_loss,
            x0=np.array([1.0, 0.0], dtype=np.float64),
            bounds=((0.25, 3.0), (-3.0, 2.0)),
            method="L-BFGS-B",
        )
        cand_a = round(float(opt_p.x[0]), 6)
        cand_b = round(float(opt_p.x[1]), 6)
        platt_candidates.append((cand_a, cand_b))

        # Exact downward shift projection: if (cand_a, cand_b) violates FP@tau, compute tightest safe shift
        if enforce_hitl_fp_safety and np.any(fp_mask):
            aff_fp = (cand_a * logits[fp_mask]) + cand_b
            if int(np.sum(sigmoid_vec(aff_fp) >= tau)) > fp_before:
                sorted_fp_z = np.sort(cand_a * logits[fp_mask])[::-1]
                pivot_z = float(sorted_fp_z[fp_before])
                safe_b = round(min(cand_b, tau_logit - pivot_z - 1e-3), 6)
                if -3.0 <= safe_b <= 2.0:
                    platt_candidates.append((cand_a, safe_b))

    evaluated_platt: list[tuple[float, float, float, float, float, int]] = []
    for cand_a, cand_b in platt_candidates:
        cal_p = sigmoid_vec((cand_a * logits) + cand_b)
        fp_p = int(np.sum((cal_p >= tau) & fp_mask))
        if enforce_hitl_fp_safety and fp_p > fp_before:
            continue
        nll_p = compute_binary_nll_vec(cal_p, labels)
        ece_p = compute_ece_vec(cal_p, labels, num_bins=num_bins)
        brier_p = compute_brier_score_vec(cal_p, labels)
        evaluated_platt.append((cand_a, cand_b, nll_p, ece_p, brier_p, fp_p))

    # Prefer safe Platt candidates that also preserve/improve ECE and NLL (true probability calibration)
    strictly_calibrated_platt = [
        item for item in evaluated_platt if item[3] <= ece_before + 1e-6 and item[2] <= nll_before + 1e-6
    ]
    platt_pool = strictly_calibrated_platt if strictly_calibrated_platt else evaluated_platt
    best_a, best_b, nll_after_p, ece_after_p, brier_after_p, fp_after_p = min(
        platt_pool,
        key=lambda item: (item[2] + (0.5 * item[3]), item[5]),
    )

    # Select strictly between temperature_scaling and platt_scaling on `val`
    temp_is_safe = (not enforce_hitl_fp_safety) or (fp_after_t <= fp_before)
    temp_improves_ece = ece_after_t <= ece_before + 1e-6
    platt_improves_ece = ece_after_p <= ece_before + 1e-6
    platt_beats_temp = (
        (platt_improves_ece and not temp_improves_ece)
        or (
            (platt_improves_ece or not temp_improves_ece)
            and (
                (nll_after_p + 0.002 < nll_after_t and ece_after_p <= ece_after_t + 0.005)
                or (ece_after_p + 0.005 < ece_after_t and nll_after_p <= nll_after_t + 0.005)
                or (fp_after_p < fp_after_t and nll_after_p <= nll_after_t + 0.002 and ece_after_p <= ece_after_t + 0.005)
            )
        )
    )
    if (not temp_is_safe) or platt_beats_temp:
        chosen_method = "platt_scaling"
        nll_after = nll_after_p
        ece_after = ece_after_p
        brier_after = brier_after_p
        fp_after = fp_after_p
    else:
        chosen_method = "temperature_scaling"
        nll_after = nll_after_t
        ece_after = ece_after_t
        brier_after = brier_after_t
        fp_after = fp_after_t

    return CalibrationFitResult(
        method=chosen_method,
        temperature=best_t,
        platt_scale_a=best_a,
        platt_shift_b=best_b,
        val_samples=int(probs.size),
        val_positive_rate=round(float(np.mean(labels)), 6),
        val_nll_before=round(nll_before, 6),
        val_nll_after=round(nll_after, 6),
        val_ece_before=round(ece_before, 6),
        val_ece_after=round(ece_after, 6),
        val_brier_before=round(brier_before, 6),
        val_brier_after=round(brier_after, 6),
        val_high_conf_fp_before_tau80=fp_before,
        val_high_conf_fp_after_tau80=fp_after,
    )


class IdentityCalibrator:
    """Pass-through calibrator explicitly marking predictions as uncalibrated."""

    @property
    def method_name(self) -> str:
        return "identity"

    @property
    def is_calibrated(self) -> bool:
        return False

    def calibrate(
        self, raw_confidence: float, class_id: int | None = None
    ) -> float:
        _ = class_id
        return _clamp_unit_probability(raw_confidence)


class TemperatureScalingCalibrator:
    """Single-parameter Temperature Scaling calibrator fitted on validation set."""

    def __init__(self, temperature: float) -> None:
        if not math.isfinite(temperature) or temperature <= 0.0:
            raise ValueError("Temperature T must be a finite positive number")
        self._temperature = float(temperature)

    @property
    def temperature(self) -> float:
        return self._temperature

    @property
    def method_name(self) -> str:
        return "temperature_scaling"

    @property
    def is_calibrated(self) -> bool:
        return True

    def calibrate(
        self, raw_confidence: float, class_id: int | None = None
    ) -> float:
        _ = class_id
        logit = _prob_to_logit(raw_confidence)
        return _clamp_unit_probability(_sigmoid(logit / self._temperature))


class PlattScalingCalibrator:
    """Affine logit Platt calibrator with optional per-class `(scale_a, shift_b)`."""

    def __init__(
        self,
        *,
        scale_a: float,
        shift_b: float,
        per_class_params: Mapping[int, tuple[float, float]] | None = None,
    ) -> None:
        if not (math.isfinite(scale_a) and math.isfinite(shift_b)):
            raise ValueError("Platt scaling parameters must be finite")
        self._scale_a = float(scale_a)
        self._shift_b = float(shift_b)
        self._per_class: dict[int, tuple[float, float]] = {}
        if per_class_params:
            for cls_id, (a_val, b_val) in per_class_params.items():
                if not (math.isfinite(a_val) and math.isfinite(b_val)):
                    raise ValueError("Per-class Platt parameters must be finite")
                self._per_class[int(cls_id)] = (float(a_val), float(b_val))

    @property
    def scale_a(self) -> float:
        return self._scale_a

    @property
    def shift_b(self) -> float:
        return self._shift_b

    @property
    def method_name(self) -> str:
        return "platt_scaling"

    @property
    def is_calibrated(self) -> bool:
        return True

    def calibrate(
        self, raw_confidence: float, class_id: int | None = None
    ) -> float:
        scale_a, shift_b = (
            self._per_class.get(class_id, (self._scale_a, self._shift_b))
            if class_id is not None
            else (self._scale_a, self._shift_b)
        )
        logit = _prob_to_logit(raw_confidence)
        return _clamp_unit_probability(_sigmoid(scale_a * logit + shift_b))


# ==============================================================================
# THUẬT TOÁN: Khởi tạo Bộ Hiệu chuẩn Độ tin cậy từ Biến Môi trường hoặc Artifact
# - Ưu tiên biến môi trường `CALIBRATION_METHOD` (`identity`, `temperature_scaling`, `platt_scaling`).
# - Khi chạy suy luận YOLO thực tế (`use_artifact_default=True`) và biến môi trường chưa đặt,
#   tự động nạp bộ hiệu chuẩn hậu nghiệm đã fit trên `split='val'` từ `yolo_model_artifact.json`.
# - Độ phức tạp: Time O(1), Space O(1).
# ==============================================================================
def build_calibrator_from_env(
    *,
    use_artifact_default: bool = False,
    artifact_manifest_path: Path | None = None,
) -> ConfidenceCalibrator:
    """Construct post-hoc calibrator from environment variables or fitted model artifact."""
    raw_env_method = os.getenv("CALIBRATION_METHOD", "").strip().lower()
    if raw_env_method:
        if raw_env_method == "identity":
            return IdentityCalibrator()
        if raw_env_method == "temperature_scaling":
            raw_temp = os.getenv("CALIBRATION_TEMPERATURE", "").strip()
            if not raw_temp:
                raise DetectorConfigurationError(
                    "Thiếu tham số CALIBRATION_TEMPERATURE cho phương pháp temperature_scaling.",
                    details={"reason": "missing_calibration_temperature"},
                )
            return TemperatureScalingCalibrator(temperature=float(raw_temp))
        if raw_env_method == "platt_scaling":
            raw_a = os.getenv("CALIBRATION_PLATT_A", "").strip()
            raw_b = os.getenv("CALIBRATION_PLATT_B", "").strip()
            if not raw_a or not raw_b:
                raise DetectorConfigurationError(
                    "Thiếu tham số CALIBRATION_PLATT_A hoặc CALIBRATION_PLATT_B cho platt_scaling.",
                    details={"reason": "missing_platt_parameters"},
                )
            return PlattScalingCalibrator(scale_a=float(raw_a), shift_b=float(raw_b))
        raise DetectorConfigurationError(
            "Phương pháp hiệu chỉnh xác suất không được hỗ trợ.",
            details={"reason": "unsupported_calibration_method", "method": raw_env_method},
        )

    if use_artifact_default:
        manifest_path = artifact_manifest_path or _DEFAULT_ARTIFACT_JSON
        if manifest_path.is_file():
            try:
                manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
                cal_cfg = manifest.get("calibration")
                if isinstance(cal_cfg, Mapping):
                    cal_method = str(cal_cfg.get("method", "")).strip().lower()
                    if cal_method == "temperature_scaling" and cal_cfg.get("temperature"):
                        return TemperatureScalingCalibrator(
                            temperature=float(cal_cfg["temperature"])
                        )
                    if (
                        cal_method == "platt_scaling"
                        and cal_cfg.get("platt_scale_a") is not None
                        and cal_cfg.get("platt_shift_b") is not None
                    ):
                        per_cls_raw = cal_cfg.get("per_class_params")
                        per_cls: dict[int, tuple[float, float]] | None = None
                        if isinstance(per_cls_raw, Mapping):
                            per_cls = {
                                int(k): (float(v[0]), float(v[1]))
                                for k, v in per_cls_raw.items()
                                if isinstance(v, (list, tuple)) and len(v) == 2
                            }
                        return PlattScalingCalibrator(
                            scale_a=float(cal_cfg["platt_scale_a"]),
                            shift_b=float(cal_cfg["platt_shift_b"]),
                            per_class_params=per_cls,
                        )
            except (OSError, ValueError, KeyError, TypeError) as exc:
                logger.warning(
                    "Failed to load calibration config from %s (%s); falling back to IdentityCalibrator.",
                    manifest_path.name,
                    type(exc).__name__,
                )

    return IdentityCalibrator()


def compute_ece(
    confidences: np.ndarray | list[float],
    is_correct: np.ndarray | list[int],
    *,
    num_bins: int = 15,
) -> float:
    """Backward-compatible wrapper around `compute_ece_vec`."""
    return round(
        compute_ece_vec(
            np.asarray(confidences, dtype=np.float64),
            np.asarray(is_correct, dtype=np.float64),
            num_bins=num_bins,
        ),
        6,
    )


def fit_temperature_scaling(
    raw_confidences: np.ndarray | list[float],
    is_correct: np.ndarray | list[int],
) -> tuple[float, float, float]:
    """Fit HITL-safe Temperature Scaling `T*` on validation detections; return `(T*, nll_before, nll_after)`."""
    probs = np.asarray(raw_confidences, dtype=np.float64)
    labels = np.asarray(is_correct, dtype=np.float64)
    res = fit_posthoc_calibration_on_val(probs, labels)
    temp_probs = sigmoid_vec(probs_to_logits_vec(probs) / res.temperature)
    nll_after_t = round(compute_binary_nll_vec(temp_probs, labels), 6)
    return res.temperature, res.val_nll_before, nll_after_t


def load_calibrator_from_artifact(
    artifact_json_path: Path | str | None = None,
) -> ConfidenceCalibrator:
    """Load fitted post-hoc calibrator from `yolo_model_artifact.json`."""
    return build_calibrator_from_env(
        use_artifact_default=True,
        artifact_manifest_path=Path(artifact_json_path) if artifact_json_path else None,
    )
