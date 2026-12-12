"""Online SGD state updater mixin enforcing ADR-012 timestamp deduplication."""

from __future__ import annotations

from collections.abc import Sequence
from datetime import datetime, timezone
import logging
from typing import Any
from uuid import UUID
import numpy as np
from .cold_start import _coerce_schema_feature_vector, _verify_state_ownership
from .config import PersonalizationConfig, _ensure_uuid
from .features import RecipeFeatureVector
from .logistic_sgd import (
    _normalize_utc,
    resolve_explicit_feedback_label,
    update_lr_weights_sgd,
)
from .models import (
    ModelStateUpdate,
    PersonalizationFeedback,
    PersonalizationResult,
    UserModelState,
)
from .repositories import UserPersonalizationRepository

logger = logging.getLogger(__name__)


class _PersonalizationUpdateMixin:
    """Mixin implementing ADR-012 explicit-feedback online SGD state updates."""

    _repository: UserPersonalizationRepository
    _config: PersonalizationConfig

    def predict(self, *args: Any, **kwargs: Any) -> PersonalizationResult: ...

    def update_from_feedback(
        self,
        authenticated_user_id: UUID,
        recipe_feature_vector: RecipeFeatureVector | Sequence[float] | np.ndarray,
        feedback: PersonalizationFeedback,
        *,
        user_model_state: UserModelState | None = None,
        content_score_base: float | None = None,
    ) -> PersonalizationResult:
        """Validate explicit feedback, update ONLY `authenticated_user_id` state, and persist."""
        uid = _ensure_uuid(authenticated_user_id, field_name="authenticated_user_id")
        vec = _coerce_schema_feature_vector(
            recipe_feature_vector, config=self._config
        )

        current = (
            user_model_state
            if user_model_state is not None
            else self._repository.get_user_model_state(uid)
        )
        if current is not None:
            _verify_state_ownership(current, uid, self._config)
        else:
            current = UserModelState(
                user_id=uid,
                theta_user=None,
                feedback_count=0,
                model_version=self._config.model_version,
                schema_version=self._config.feature_schema_version,
                personalization_enabled=self._config.enabled_by_default,
            )

        resolved_label, reason = resolve_explicit_feedback_label(
            feedback, authenticated_user_id=uid, config=self._config
        )

        if not self._config.enabled_by_default or not current.personalization_enabled:
            pred = self.predict(
                uid,
                vec,
                user_model_state=current,
                content_score_base=content_score_base,
            )
            skipped = ModelStateUpdate(
                applied=False,
                action="skipped",
                reason="personalization_disabled",
                previous_feedback_count=current.feedback_count,
                new_feedback_count=current.feedback_count,
                resolved_label=None,
                new_state=current,
                model_version=self._config.model_version,
                schema_version=self._config.feature_schema_version,
            )
            return PersonalizationResult(
                personalization_probability=pred.personalization_probability,
                model_state_update=skipped,
                model_version=pred.model_version,
                schema_version=pred.schema_version,
                is_cold_start=pred.is_cold_start,
                cold_start_source=pred.cold_start_source,
                effective_lambda=pred.effective_lambda,
                blended_score=pred.blended_score,
            )

        if resolved_label is None:
            pred = self.predict(
                uid,
                vec,
                user_model_state=current,
                content_score_base=content_score_base,
            )
            skipped = ModelStateUpdate(
                applied=False,
                action="skipped",
                reason=reason,
                previous_feedback_count=current.feedback_count,
                new_feedback_count=current.feedback_count,
                resolved_label=None,
                new_state=current,
                model_version=self._config.model_version,
                schema_version=self._config.feature_schema_version,
            )
            logger.debug(
                "Personalization update skipped (reason=%s, model_version=%s)",
                reason,
                self._config.model_version,
            )
            return PersonalizationResult(
                personalization_probability=pred.personalization_probability,
                model_state_update=skipped,
                model_version=pred.model_version,
                schema_version=pred.schema_version,
                is_cold_start=pred.is_cold_start,
                cold_start_source=pred.cold_start_source,
                effective_lambda=pred.effective_lambda,
                blended_score=pred.blended_score,
            )

        recipe_key = str(feedback.recipe_id)
        fb_ts = _normalize_utc(feedback.updated_at)
        prev_iso = current.recipe_feedback_timestamps.get(recipe_key)
        if fb_ts is not None and prev_iso is not None:
            prev_ts = _normalize_utc(datetime.fromisoformat(prev_iso))
            if prev_ts is not None and fb_ts < prev_ts:
                pred = self.predict(
                    uid,
                    vec,
                    user_model_state=current,
                    content_score_base=content_score_base,
                )
                stale = ModelStateUpdate(
                    applied=False,
                    action="skipped",
                    reason="stale_feedback_timestamp_adr012",
                    previous_feedback_count=current.feedback_count,
                    new_feedback_count=current.feedback_count,
                    resolved_label=resolved_label,
                    new_state=current,
                    model_version=self._config.model_version,
                    schema_version=self._config.feature_schema_version,
                )
                return PersonalizationResult(
                    personalization_probability=pred.personalization_probability,
                    model_state_update=stale,
                    model_version=pred.model_version,
                    schema_version=pred.schema_version,
                    is_cold_start=pred.is_cold_start,
                    cold_start_source=pred.cold_start_source,
                    effective_lambda=pred.effective_lambda,
                    blended_score=pred.blended_score,
                )

        if current.theta_user is not None:
            base_theta: Sequence[float] = current.theta_user
        elif (
            self._config.global_model_validated
            and self._config.validated_global_weights is not None
        ):
            base_theta = self._config.validated_global_weights
        else:
            base_theta = [0.0] * self._config.feature_dimension

        new_theta_list = update_lr_weights_sgd(
            base_theta,
            vec,
            resolved_label,
            config=self._config,
        )
        now_utc = fb_ts or datetime.now(timezone.utc)
        next_timestamps = dict(current.recipe_feedback_timestamps)
        is_first_for_recipe = recipe_key not in next_timestamps
        next_timestamps[recipe_key] = now_utc.isoformat()
        next_count = (
            current.feedback_count + 1
            if is_first_for_recipe
            else current.feedback_count
        )
        next_count = max(1, next_count)

        updated_state = UserModelState(
            user_id=uid,
            theta_user=tuple(new_theta_list),
            feedback_count=next_count,
            model_version=self._config.model_version,
            schema_version=self._config.feature_schema_version,
            personalization_enabled=True,
            recipe_feedback_timestamps=next_timestamps,
            updated_at=now_utc,
        )
        saved_state = self._repository.save_user_model_state(updated_state)
        _verify_state_ownership(saved_state, uid, self._config)

        post_pred = self.predict(
            uid,
            vec,
            user_model_state=saved_state,
            content_score_base=content_score_base,
        )
        state_update = ModelStateUpdate(
            applied=True,
            action="sgd_update",
            reason=reason,
            previous_feedback_count=current.feedback_count,
            new_feedback_count=saved_state.feedback_count,
            resolved_label=resolved_label,
            new_state=saved_state,
            model_version=self._config.model_version,
            schema_version=self._config.feature_schema_version,
        )
        logger.debug(
            "Personalization SGD update applied (model_version=%s, schema=%s)",
            self._config.model_version,
            self._config.feature_schema_version,
        )
        return PersonalizationResult(
            personalization_probability=post_pred.personalization_probability,
            model_state_update=state_update,
            model_version=self._config.model_version,
            schema_version=self._config.feature_schema_version,
            is_cold_start=post_pred.is_cold_start,
            cold_start_source=post_pred.cold_start_source,
            effective_lambda=post_pred.effective_lambda,
            blended_score=post_pred.blended_score,
        )

    # THUẬT TOÁN: Huấn luyện lại Hồi quy Logistic L2 trên Mẫu Khử trùng Lặp (`TP 08`, Chống Weight Inflation)
    # Cơ chế: Tối ưu batch L2-regularized Logistic Regression bằng vector hóa NumPy trên tập mẫu đã khử trùng
    #         theo `(user_id, recipe_id)` mới nhất (`X ∈ R^{N×18}, y ∈ {0, 1}`), kẹp biên trọng số `[-clip, clip]`.
    #         Khi người dùng sửa 5 sao -> 1 sao hoặc lưu lặp lại, trọng số hội tụ sạch tuyệt đối không bị phồng gradient.
    # Độ phức tạp: Time O(E * N * d) với E=60 epochs, Space O(N * d).
    def refit_from_deduplicated_samples(
        self,
        authenticated_user_id: UUID,
        samples: Sequence[tuple[str, RecipeFeatureVector | Sequence[float] | np.ndarray, int, datetime]],
        *,
        epochs: int = 60,
    ) -> UserModelState:
        """Deterministically refit 18-dim L2-regularized LR weights from deduplicated per-recipe samples."""
        uid = _ensure_uuid(authenticated_user_id, field_name="authenticated_user_id")
        current = self._repository.get_user_model_state(uid)
        if current is not None:
            _verify_state_ownership(current, uid, self._config)
            if not current.personalization_enabled:
                return current

        # Deduplicate strictly by recipe_id keeping the latest timestamp (`ADR-012`)
        latest_by_recipe: dict[str, tuple[np.ndarray, float, datetime]] = {}
        for recipe_key, raw_vec, label, ts in samples:
            norm_ts = _normalize_utc(ts) or datetime.now(timezone.utc)
            prev = latest_by_recipe.get(recipe_key)
            if prev is not None and norm_ts < prev[2]:
                continue
            vec = _coerce_schema_feature_vector(raw_vec, config=self._config)
            latest_by_recipe[recipe_key] = (
                np.asarray(vec.values, dtype=np.float64),
                1.0 if int(label) >= 1 else 0.0,
                norm_ts,
            )

        dim = self._config.feature_dimension
        if not latest_by_recipe:
            empty_state = UserModelState(
                user_id=uid,
                theta_user=None,
                feedback_count=0,
                model_version=self._config.model_version,
                schema_version=self._config.feature_schema_version,
                personalization_enabled=True,
                recipe_feedback_timestamps={},
                updated_at=datetime.now(timezone.utc),
            )
            return self._repository.save_user_model_state(empty_state)

        ordered_items = sorted(latest_by_recipe.items(), key=lambda kv: (kv[1][2], kv[0]))
        x_mat = np.vstack([item[1][0] for item in ordered_items])
        y_vec = np.asarray([item[1][1] for item in ordered_items], dtype=np.float64)
        timestamps_map = {rid: item[2].isoformat() for rid, item in ordered_items}

        theta = np.zeros(dim, dtype=np.float64)
        lr = float(self._config.learning_rate)
        l2_reg = float(self._config.l2_reg)
        max_logit = float(self._config.max_logit_abs)
        max_norm = float(self._config.max_weight_norm)
        reg_mask = np.ones(dim, dtype=np.float64)
        if not self._config.regularize_bias:
            reg_mask[0] = 0.0
        n_samples = float(len(ordered_items))
        pos_count = float(np.sum(y_vec >= 0.5))
        neg_count = n_samples - pos_count
        if pos_count > 0.0 and neg_count > 0.0:
            # Class-balanced weighting prevents negative-class bias collapse when users dislike more recipes than they like
            sample_weights = np.where(
                y_vec >= 0.5,
                n_samples / (2.0 * pos_count),
                n_samples / (2.0 * neg_count),
            )
        else:
            sample_weights = np.ones(len(ordered_items), dtype=np.float64)

        for _ in range(max(1, int(epochs))):
            logits = np.clip(x_mat @ theta, -max_logit, max_logit)
            probs = 1.0 / (1.0 + np.exp(-logits))
            grad = (((probs - y_vec) * sample_weights) @ x_mat) / n_samples + (
                l2_reg * reg_mask * theta
            )
            theta = theta - (lr * grad)
            norm = float(np.linalg.norm(theta))
            if norm > max_norm:
                theta = theta * (max_norm / norm)

        now_utc = ordered_items[-1][1][2]
        updated_state = UserModelState(
            user_id=uid,
            theta_user=tuple(round(float(v), 6) for v in theta),
            feedback_count=len(ordered_items),
            model_version=self._config.model_version,
            schema_version=self._config.feature_schema_version,
            personalization_enabled=True,
            recipe_feedback_timestamps=timestamps_map,
            updated_at=now_utc,
        )
        saved_state = self._repository.save_user_model_state(updated_state)
        _verify_state_ownership(saved_state, uid, self._config)
        return saved_state
