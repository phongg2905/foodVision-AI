import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VisionScanPanel } from '../VisionScanPanel';
import { detectIngredientsFromImage, normalizeDetectResponse, type DetectImageWithMetaResult } from '../../../shared/api/aiDetectApi';
import { MOCK_MAIN_INGREDIENTS } from '../../../shared/api/mockData';
import { FALLBACK_64X64_PNG_BYTES } from '../../../test/scanFiles';

vi.mock('../../auth/AuthContext', () => ({ useAuth: () => ({ user: null, isAuthenticated: false, openAuthModal: vi.fn() }) }));
vi.mock('../../../shared/api/aiDetectApi', async (original) => ({ ...await original<typeof import('../../../shared/api/aiDetectApi')>(), detectIngredientsFromImage: vi.fn() }));

const tomato = MOCK_MAIN_INGREDIENTS.find((item) => item.slug === 'ca-chua')!;
const tofu = MOCK_MAIN_INGREDIENTS.find((item) => item.slug === 'dau-hu')!;
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}
function result(id: string, name: string): DetectImageWithMetaResult {
  return {
    response: { scan_id: null, model_version: 'test', detections: [], suggested_ingredients: [], clear_ingredients: [{ ingredient_id: id, name_vi: name, max_confidence: .95 }], uncertain_ingredients: [] },
    inspection: { ok: true, exifOrientation: 1, swapsAxes: false, mimeType: 'image/png' },
  };
}
function panel() {
  const confirm = vi.fn();
  render(<VisionScanPanel catalogIngredients={MOCK_MAIN_INGREDIENTS} onConfirmHitlIngredients={confirm} onClose={vi.fn()} onFallbackToManual={vi.fn()} />);
  return confirm;
}
function image(name: string) { return new File([FALLBACK_64X64_PNG_BYTES], name, { type: 'image/png' }); }

describe('Scan replacement and confirmation', () => {
  beforeEach(() => { vi.mocked(detectIngredientsFromImage).mockReset(); });

  it('adds a missed ingredient without losing confirmed items or attributing it to the scan', async () => {
    const user = userEvent.setup();
    const response = result(tomato.id, tomato.name_vi);
    response.response.scan_id = 'sample-id';
    vi.mocked(detectIngredientsFromImage).mockResolvedValue(response);
    const confirm = panel();
    expect(screen.getByRole('heading', { name: 'Quét nguyên liệu bằng AI' })).toBeInTheDocument();
    await user.upload(screen.getByTestId('vision-file-input'), image('tomato.png'));
    await user.click(await screen.findByText('Thêm nguyên liệu bị bỏ sót'));
    await user.type(screen.getByLabelText('Tìm nguyên liệu bổ sung'), 'dau hu');
    await user.click(screen.getByRole('button', { name: tofu.name_vi }));
    expect(screen.getByTestId('hitl-apply-btn')).toHaveTextContent('(2)');
    await user.click(screen.getByTestId('hitl-apply-btn'));
    expect(confirm).toHaveBeenCalledWith([tomato, tofu], null);
  });

  it('resets manual additions when scanning another image', async () => {
    const user = userEvent.setup();
    vi.mocked(detectIngredientsFromImage).mockResolvedValue(result(tomato.id, tomato.name_vi));
    panel();
    await user.upload(screen.getByTestId('vision-file-input'), image('tomato.png'));
    await user.click(await screen.findByText('Thêm nguyên liệu bị bỏ sót'));
    await user.type(screen.getByLabelText('Tìm nguyên liệu bổ sung'), 'dau hu');
    await user.click(screen.getByRole('button', { name: tofu.name_vi }));
    await user.click(screen.getByTestId('vision-change-image-btn'));
    expect(screen.getByTestId('vision-dropzone')).toBeInTheDocument();
    await user.upload(screen.getByTestId('vision-file-input'), image('new.png'));
    expect(await screen.findByTestId('hitl-apply-btn')).toHaveTextContent('(1)');
  });

  it('ignores a late response from the replaced photo and confirms only once', async () => {
    const user = userEvent.setup();
    const first = deferred<DetectImageWithMetaResult>();
    const second = deferred<DetectImageWithMetaResult>();
    vi.mocked(detectIngredientsFromImage).mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const confirm = panel();
    await user.upload(screen.getByTestId('vision-file-input'), image('first.png'));
    const firstSignal = vi.mocked(detectIngredientsFromImage).mock.calls[0][1]?.signal;
    await user.upload(screen.getByTestId('vision-file-input'), image('second.png'));
    expect(firstSignal?.aborted).toBe(true);
    await act(async () => { second.resolve(result(tofu.id, tofu.name_vi)); });
    await act(async () => { first.resolve(result(tomato.id, tomato.name_vi)); });
    await user.dblClick(screen.getByTestId('hitl-apply-btn'));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm.mock.calls[0][0].map((item: { id: string }) => item.id)).toEqual([tofu.id]);
  });

  it('cancels without allowing the cancelled response to restore results', async () => {
    const user = userEvent.setup();
    const pending = deferred<DetectImageWithMetaResult>();
    vi.mocked(detectIngredientsFromImage).mockReturnValue(pending.promise);
    panel();
    await user.upload(screen.getByTestId('vision-file-input'), image('cancel.png'));
    await user.click(screen.getByRole('button', { name: 'Hủy quét' }));
    await act(async () => { pending.resolve(result(tomato.id, tomato.name_vi)); });
    expect(screen.queryByTestId('hitl-apply-btn')).not.toBeInTheDocument();
    expect(vi.mocked(detectIngredientsFromImage).mock.calls[0][1]?.signal?.aborted).toBe(true);
  });


  it('keeps conflicting and low confidence IDs in review, once each', () => {
    const entry = { ingredient_id: tomato.id, name_vi: tomato.name_vi, max_confidence: .95 };
    const normalized = normalizeDetectResponse({ ...result(tomato.id, tomato.name_vi).response, clear_ingredients: [entry, { ...entry, ingredient_id: tofu.id, max_confidence: .6 }], uncertain_ingredients: [{ ...entry, max_confidence: .7 }] });
    expect(normalized.clear_ingredients).toEqual([]);
    expect(normalized.uncertain_ingredients.map((item) => item.ingredient_id)).toEqual([tomato.id, tofu.id]);
  });
});
