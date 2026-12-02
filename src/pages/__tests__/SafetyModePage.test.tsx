import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider } from '../../context/AppContext';
import { ThemeProvider } from '../../context/ThemeContext';
import { I18nProvider } from '../../i18n';
import { api } from '../../services/api';
import { SafetyStatusCard } from '../../components/domain/SafetyStatusCard';
import { SafetyModePage } from '../SafetyModePage';

function renderSafetyApp(initialEntry = '/safety') {
  return render(
    <ThemeProvider>
      <I18nProvider>
        <AppProvider>
          <MemoryRouter initialEntries={[initialEntry]}>
            <Routes>
              <Route
                path="/"
                element={
                  <div>
                    <SafetyStatusCard />
                  </div>
                }
              />
              <Route path="/safety" element={<SafetyModePage />} />
            </Routes>
          </MemoryRouter>
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

const originalMediaDevices = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices');
const originalShare = Object.getOwnPropertyDescriptor(navigator, 'share');
const originalCanShare = Object.getOwnPropertyDescriptor(navigator, 'canShare');

function restoreNavigatorProp(
  prop: 'mediaDevices' | 'share' | 'canShare',
  desc: PropertyDescriptor | undefined
) {
  if (desc) {
    Object.defineProperty(navigator, prop, desc);
  } else {
    Object.defineProperty(navigator, prop, { configurable: true, value: undefined });
  }
}

describe('SafetyModePage, SafetyStatusCard & EmergencyContactsManager', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.setItem('amin_language', 'en');
    vi.spyOn(api, 'getSession').mockResolvedValue({
      pseudonym: 'test_user',
      onboarding_completed: true,
      location_consent: false,
      consent_updated_at: null,
      language: 'en',
      theme: 'light',
      notifications: { zone_updates: false },
      rate_limit: { recent_report_timestamps: [], max_reports_per_hour: 3 },
    });
    vi.spyOn(api, 'getZones').mockResolvedValue({
      min_display_threshold: 5,
      window_days: 14,
      zones: [],
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    restoreNavigatorProp('mediaDevices', originalMediaDevices);
    restoreNavigatorProp('share', originalShare);
    restoreNavigatorProp('canShare', originalCanShare);
  });

  it('enforces 800ms hold on Yellow/Red for pointer and resets cleanly on Green', async () => {
    renderSafetyApp('/safety');

    const greenBtn = screen.getByRole('button', { name: /green/i });
    const yellowBtn = screen.getByRole('button', { name: /yellow/i });
    expect(greenBtn).toHaveAttribute('aria-pressed', 'true');

    // Quick tap (< 800ms) must NOT activate Yellow
    fireEvent.pointerDown(yellowBtn);
    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.pointerUp(yellowBtn);
    expect(greenBtn).toHaveAttribute('aria-pressed', 'true');
    expect(yellowBtn).toHaveAttribute('aria-pressed', 'false');

    // Full 800ms hold activates Yellow
    fireEvent.pointerDown(yellowBtn);
    await act(async () => {
      vi.advanceTimersByTime(850);
    });
    expect(yellowBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/opens a whatsapp draft only/i)).toBeInTheDocument();

    // Tap Green resets back to Green
    fireEvent.pointerDown(greenBtn);
    expect(greenBtn).toHaveAttribute('aria-pressed', 'true');
    expect(yellowBtn).toHaveAttribute('aria-pressed', 'false');
  });

  it('supports keyboard Enter/Space 800ms hold and ignores repeated keydown events', async () => {
    renderSafetyApp('/safety');

    const greenBtn = screen.getByRole('button', { name: /green/i });
    const yellowBtn = screen.getByRole('button', { name: /yellow/i });

    // Brief Enter does not activate
    fireEvent.keyDown(yellowBtn, { key: 'Enter', repeat: false });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.keyUp(yellowBtn, { key: 'Enter' });
    expect(greenBtn).toHaveAttribute('aria-pressed', 'true');

    // Holding Space for 800ms with OS key-repeat events activates without resetting timer
    fireEvent.keyDown(yellowBtn, { key: ' ', repeat: false });
    act(() => {
      vi.advanceTimersByTime(450);
    });
    fireEvent.keyDown(yellowBtn, { key: ' ', repeat: true });
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(yellowBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('validates phone numbers and updates WhatsApp links immediately when contacts are added, edited, or deleted', async () => {
    renderSafetyApp('/safety');

    const nameInput = screen.getByLabelText('Name');
    const phoneInput = screen.getByLabelText('WhatsApp phone');
    const addBtn = screen.getByRole('button', { name: 'Add contact' });

    // Invalid phone number
    fireEvent.change(nameInput, { target: { value: 'Bob' } });
    fireEvent.change(phoneInput, { target: { value: 'abc123' } });
    fireEvent.click(addBtn);
    expect(screen.getByRole('alert')).toHaveTextContent(/invalid phone number/i);

    // Valid domestic phone number
    fireEvent.change(nameInput, { target: { value: 'Alice' } });
    fireEvent.change(phoneInput, { target: { value: '0612345678' } });
    fireEvent.click(addBtn);
    expect(screen.getByText('+212612345678')).toBeInTheDocument();

    // Activate Yellow immediately without reload
    const yellowBtn = screen.getByRole('button', { name: /yellow/i });
    fireEvent.pointerDown(yellowBtn);
    await act(async () => {
      vi.advanceTimersByTime(850);
    });

    const waLink = screen.getByRole('link', { name: /open whatsapp · alice/i });
    expect(waLink).toHaveAttribute('href', expect.stringContaining('https://wa.me/212612345678?text='));

    // Edit Alice -> Alice Updated
    fireEvent.click(screen.getByRole('button', { name: 'Edit Alice' }));
    const editNameInputs = screen.getAllByLabelText('Name');
    fireEvent.change(editNameInputs[0], { target: { value: 'Alice Updated' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('link', { name: /open whatsapp · alice updated/i })).toBeInTheDocument();

    // Delete contact shows explicit no-contacts alert
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByText(/no emergency contacts configured/i)).toBeInTheDocument();
  });

  it('synchronizes active state from SafetyStatusCard on Home to SafetyModePage', async () => {
    renderSafetyApp('/');

    const yellowBtn = screen.getByRole('button', { name: /yellow/i });
    fireEvent.pointerDown(yellowBtn);
    await act(async () => {
      vi.advanceTimersByTime(850);
    });

    expect(screen.getByRole('heading', { name: 'Safety status' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /yellow/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('captures camera frames in Red mode, stops tracks, prevents overlap, cleans up on Green reset, and handles Web Share', async () => {
    const stopSpy = vi.fn();
    const getUserMedia = vi.fn().mockImplementation(async () => ({
      getTracks: () => [{ stop: stopSpy }],
    }));
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,AAAA');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      blob: async () => new Blob(['img'], { type: 'image/jpeg' }),
    } as Response);

    const { unmount } = renderSafetyApp('/safety');

    const redBtn = screen.getByRole('button', { name: /red/i });
    fireEvent.pointerDown(redBtn);
    await act(async () => {
      vi.advanceTimersByTime(850);
    });

    // Official police link remains 19 without navigating window
    const policeLink = screen.getByRole('link', { name: /call police \(19\)/i });
    expect(policeLink).toHaveAttribute('href', 'tel:19');

    // Allow front + back 250ms warmups to finish
    await act(async () => {
      await vi.advanceTimersByTimeAsync(600);
    });

    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(stopSpy).toHaveBeenCalledTimes(2);

    const shareBtn = screen.getByRole('button', { name: /send photos \(2\)/i });

    // 1. Unsupported sharing shows notice
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    await act(async () => {
      fireEvent.click(shareBtn);
    });
    expect(screen.getByText(/file sharing is not supported/i)).toBeInTheDocument();

    // 2. User cancellation (AbortError) produces no false error
    const shareMock = vi.fn().mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'));
    Object.defineProperty(navigator, 'share', { configurable: true, value: shareMock });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    await act(async () => {
      fireEvent.click(shareBtn);
    });
    expect(screen.queryByText(/file sharing is not supported/i)).not.toBeInTheDocument();

    // 3. Valid sharing receives actual File objects
    shareMock.mockResolvedValueOnce(undefined);
    await act(async () => {
      fireEvent.click(shareBtn);
    });
    expect(shareMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        files: expect.arrayContaining([expect.any(File)]),
      })
    );

    // 4. Resetting to Green stops capture loop and clears frames
    fireEvent.pointerDown(screen.getByRole('button', { name: /green/i }));
    expect(screen.queryByRole('button', { name: /send photos/i })).not.toBeInTheDocument();

    // Advancing 90s after Green reset must not invoke getUserMedia again
    const callsAtReset = getUserMedia.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(95_000);
    });
    expect(getUserMedia.mock.calls.length).toBe(callsAtReset);

    unmount();
  });

  it('prevents overlapping camera captures when a capture is still in flight', async () => {
    let resolveCam!: (s: MediaStream) => void;
    const pendingCam = new Promise<MediaStream>((resolve) => {
      resolveCam = resolve;
    });
    const getUserMedia = vi.fn().mockReturnValue(pendingCam);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    renderSafetyApp('/safety');
    fireEvent.pointerDown(screen.getByRole('button', { name: /red/i }));
    await act(async () => {
      vi.advanceTimersByTime(850);
    });

    expect(getUserMedia).toHaveBeenCalledTimes(1);

    // Advance past 90s interval while first capture is still pending
    await act(async () => {
      vi.advanceTimersByTime(90_000);
    });
    expect(getUserMedia).toHaveBeenCalledTimes(1);

    // Cleanup pending stream on unmount/reset
    const stopSpy = vi.fn();
    resolveCam({ getTracks: () => [{ stop: stopSpy }] } as unknown as MediaStream);
  });

  it('does not bypass the 800ms hold guard when /safety?level=red is opened directly without fromHold', () => {
    const getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia },
    });

    renderSafetyApp('/safety?level=red');

    expect(screen.getByRole('button', { name: /green/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /red/i })).toHaveAttribute('aria-pressed', 'false');
    expect(getUserMedia).not.toHaveBeenCalled();
  });
});
