import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Preferences } from "./Preferences";
import { createDemoBackend } from "../dev/fixtures";
import { cleanupOptions, defaultPreferences, type TrayAction } from "../lib/types";
import { memoryLevel, preferencesError } from "../lib/preferences";
import defaults from "../../tests/fixtures/preferences.json";

async function setup(preferences = defaultPreferences) {
  const backend = createDemoBackend();
  await backend.savePreferences(preferences);
  const base = await backend.bootstrap();
  const onSaved = vi.fn();
  const onClose = vi.fn();
  const save = vi.spyOn(backend, "savePreferences");
  render(
    <Preferences
      preferences={base.preferences}
      capabilities={base.capabilities}
      backend={backend}
      onSaved={onSaved}
      onClose={onClose}
    />,
  );
  return { backend, onSaved, onClose, save };
}

it("shares the complete native default contract and preserves threshold boundaries", () => {
  expect(defaultPreferences).toEqual(defaults);
  expect(defaultPreferences.autoUpdateEnabled).toBe(false);
  expect(preferencesError(defaultPreferences)).toBeNull();
  expect(memoryLevel(69.99, defaultPreferences)).toBe("normal");
  expect(memoryLevel(70, defaultPreferences)).toBe("warning");
  expect(memoryLevel(90, defaultPreferences)).toBe("danger");
  expect(
    preferencesError({ ...defaultPreferences, autoIntervalMinutes: 0 }),
  ).not.toBeNull();
  expect(
    preferencesError({ ...defaultPreferences, hotkey: "Ctrl+F25" }),
  ).not.toBeNull();
  expect(
    preferencesError({ ...defaultPreferences, hotkey: "Ctrl+Ctrl+F1" }),
  ).not.toBeNull();
});

it.each(["light", "dark", "system"] as const)(
  "saves the %s appearance through the same native preferences path",
  async (theme) => {
    const { onSaved, onClose, save, backend } = await setup({
      ...defaultPreferences,
      theme: theme === "system" ? "light" : "system",
    });
    fireEvent.click(screen.getByRole("radio", {
      name: theme === "system" ? "System" : theme === "dark" ? "Dark" : "Light",
    }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const expected = { ...defaultPreferences, theme };
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expected));
    expect(save).toHaveBeenCalledExactlyOnceWith(expected);
    expect((await backend.bootstrap()).preferences.theme).toBe(theme);
    expect(onClose).toHaveBeenCalledOnce();
  },
);

it.each([
  { startWithWindows: true, startInTray: false },
  { startWithWindows: false, startInTray: true },
])(
  "saves startWithWindows=$startWithWindows without changing startInTray=$startInTray",
  async ({ startWithWindows, startInTray }) => {
    const { backend, onSaved, onClose, save } = await setup({
      ...defaultPreferences,
      startWithWindows: !startWithWindows,
      startInTray,
    });
    const startup = screen.getByRole("switch", { name: "Start with Windows" });
    expect(startup).toHaveProperty("checked", !startWithWindows);
    fireEvent.click(startup);
    expect(startup).toHaveProperty("checked", startWithWindows);
    expect(screen.getByRole("switch", { name: "Start in Tray" })).toHaveProperty(
      "checked",
      startInTray,
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const expected = { ...defaultPreferences, startWithWindows, startInTray };
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expected));
    expect(save).toHaveBeenCalledExactlyOnceWith(expected);
    expect((await backend.bootstrap()).preferences).toEqual(expected);
    expect(onClose).toHaveBeenCalledOnce();
  },
);

it.each([true, false])(
  "saves autoUpdateEnabled=%s without changing other toggles",
  async (autoUpdateEnabled) => {
    const preferences = {
      ...defaultPreferences,
      startWithWindows: true,
      startInTray: true,
      showCleanupResults: false,
      notificationSound: false,
      autoThresholdEnabled: true,
      autoIntervalEnabled: true,
      hotkeyEnabled: true,
      autoUpdateEnabled: !autoUpdateEnabled,
    };
    const { backend, onSaved, onClose, save } = await setup(preferences);
    const updates = screen.getByRole("switch", {
      name: "Install updates automatically",
    });
    expect(updates).toHaveProperty("checked", !autoUpdateEnabled);
    expect(
      screen.getByText(
        "Check GitHub releases when OpenMemDuct starts and every 6 hours. New versions download and install automatically, then restart the app.",
      ),
    ).toBeVisible();
    fireEvent.click(updates);
    expect(updates).toHaveProperty("checked", autoUpdateEnabled);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const expected = { ...preferences, autoUpdateEnabled };
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expected));
    expect(save).toHaveBeenCalledExactlyOnceWith(expected);
    expect((await backend.bootstrap()).preferences).toEqual(expected);
    expect(onClose).toHaveBeenCalledOnce();
  },
);

it("saves both preference sections together and captures a global shortcut", async () => {
  const { onSaved, onClose } = await setup();
  fireEvent.click(screen.getByLabelText("Install updates automatically"));
  fireEvent.change(screen.getByLabelText("Warning Level"), {
    target: { value: "72" },
  });
  fireEvent.change(screen.getByLabelText("Danger Level"), {
    target: { value: "92" },
  });
  fireEvent.change(screen.getByLabelText("Tray Click"), {
    target: { value: "none" },
  });
  expect(
    screen.getByRole("combobox", { name: "Tray Scroll-Wheel Click" }),
  ).toBeVisible();
  fireEvent.click(screen.getByLabelText("Show Cleanup Results"));
  expect(screen.getByLabelText("Notification Sound")).toBeDisabled();
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(screen.getByLabelText("Clean Every"));
  fireEvent.change(screen.getByLabelText("Cleanup Interval"), {
    target: { value: "120" },
  });
  fireEvent.click(screen.getByLabelText("Enable Cleanup Shortcut"));
  fireEvent.keyDown(screen.getByLabelText("Cleanup Shortcut"), {
    key: "F2",
    code: "F2",
    ctrlKey: true,
    altKey: true,
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({
        autoUpdateEnabled: true,
        warningPercent: 72,
        dangerPercent: 92,
        singleClickAction: "none",
        showCleanupResults: false,
        autoIntervalEnabled: true,
        autoIntervalMinutes: 120,
        hotkeyEnabled: true,
        hotkey: "Ctrl+Alt+F2",
      }),
    ),
  );
  expect(onClose).toHaveBeenCalledOnce();
  expect(defaultPreferences.warningPercent).toBe(70);
});

it("keeps invalid thresholds and native save failures inside the form", async () => {
  const { onClose, save } = await setup();
  fireEvent.change(screen.getByLabelText("Warning Level"), {
    target: { value: "95" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Warning must be lower",
  );
  expect(save).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Warning Level"), {
    target: { value: "71" },
  });
  save.mockRejectedValueOnce(new Error("Shortcut is already in use"));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("already in use");
  expect(onClose).not.toHaveBeenCalled();
});

it("discards unsaved preferences on Cancel", async () => {
  const { backend, onSaved, onClose, save } = await setup();
  fireEvent.click(screen.getByRole("switch", { name: "Start with Windows" }));
  fireEvent.click(screen.getByLabelText("Start in Tray"));
  fireEvent.click(screen.getByLabelText("Install updates automatically"));
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(save).not.toHaveBeenCalled();
  expect(onSaved).not.toHaveBeenCalled();
  expect((await backend.bootstrap()).preferences).toEqual(defaultPreferences);
  expect(onClose).toHaveBeenCalledOnce();
});

it.each([
  "Start with Windows",
  "Start in Tray",
  "Install updates automatically",
])(
  "enables Save only for edits and returns to the unchanged state after reverting %s",
  async (label) => {
    await setup();
    const save = screen.getByRole("button", { name: "Save" });
    expect(screen.getByRole("switch", { name: label })).not.toBeChecked();
    expect(save).toBeDisabled();
    fireEvent.click(screen.getByRole("switch", { name: label }));
    expect(save).toBeEnabled();
    expect(screen.getByRole("status")).toHaveTextContent("Unsaved changes");
    fireEvent.click(screen.getByRole("switch", { name: label }));
    expect(save).toBeDisabled();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  },
);

it("supports keyboard tabs and focuses a validation error on the other tab", async () => {
  const { save } = await setup();
  fireEvent.change(screen.getByLabelText("Warning Level"), {
    target: { value: "" },
  });
  fireEvent.keyDown(screen.getByRole("tab", { name: "General" }), {
    key: "ArrowRight",
  });
  expect(screen.getByRole("tab", { name: "Memory" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.getByRole("tab", { name: "Memory" })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("tab", { name: "General" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.getByLabelText("Warning Level")).toHaveFocus();
  expect(screen.getByLabelText("Warning Level")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  expect(save).not.toHaveBeenCalled();
});

it("lets Escape cancel shortcut recording without changing the saved combination", async () => {
  const { onSaved } = await setup();
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(
    screen.getByRole("switch", { name: "Enable Cleanup Shortcut" }),
  );
  const shortcut = screen.getByLabelText("Cleanup Shortcut");
  fireEvent.focus(shortcut);
  expect(shortcut).toHaveValue("Press new shortcut…");
  fireEvent.keyDown(shortcut, { key: "Escape" });
  expect(shortcut).toHaveValue("Ctrl + F1");
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() =>
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ hotkeyEnabled: true, hotkey: "Ctrl+F1" }),
    ),
  );
});

it.each(
  (["singleClickAction", "middleClickAction"] as const).flatMap((key) =>
    (["toggleWindow", "cleanMemory", "none"] as TrayAction[]).map((action) => ({
      key,
      action,
      label: key === "singleClickAction" ? "Tray Click" : "Tray Scroll-Wheel Click",
    })),
  ),
)("persists $key=$action independently", async ({ key, action, label }) => {
  const original = {
    ...defaultPreferences,
    [key]: action === "none" ? "toggleWindow" as const : "none" as const,
  };
  const { backend, onSaved } = await setup(original);
  fireEvent.change(screen.getByRole("combobox", { name: label }), {
    target: { value: action },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const expected = { ...original, [key]: action };
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expected));
  expect((await backend.bootstrap()).preferences).toEqual(expected);
});

it.each(cleanupOptions)("saves the $label region selection", async ({ id, label }) => {
  const { backend, onSaved } = await setup();
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(screen.getByRole("checkbox", { name: label }));
  const regions = defaultPreferences.cleanupRegions.includes(id)
    ? defaultPreferences.cleanupRegions.filter((region) => region !== id)
    : [...defaultPreferences.cleanupRegions, id];
  expect(screen.getByText(`${regions.length} selected`)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith({
    ...defaultPreferences,
    cleanupRegions: regions,
  }));
  expect((await backend.bootstrap()).preferences.cleanupRegions).toEqual(regions);
});

it("preserves the sound choice when result notifications are disabled and reenabled", async () => {
  const { backend, onSaved } = await setup();
  const sound = screen.getByRole("switch", { name: "Notification Sound" });
  const results = screen.getByRole("switch", { name: "Show Cleanup Results" });
  fireEvent.click(sound);
  fireEvent.click(results);
  expect(sound).toBeDisabled();
  expect(sound).not.toBeChecked();
  fireEvent.click(results);
  expect(sound).toBeEnabled();
  expect(sound).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith({
    ...defaultPreferences,
    notificationSound: false,
  }));
  expect((await backend.bootstrap()).preferences.notificationSound).toBe(false);
});

it("saves threshold, interval, region and shortcut changes together across tabs", async () => {
  const { backend, onSaved } = await setup();
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(screen.getByRole("switch", { name: "Clean When Above" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Cleanup Threshold" }), {
    target: { value: "78" },
  });
  fireEvent.click(screen.getByRole("switch", { name: "Clean Every" }));
  fireEvent.change(screen.getByRole("spinbutton", { name: "Cleanup Interval" }), {
    target: { value: "120" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Working Set" }));
  fireEvent.click(screen.getByRole("switch", { name: "Enable Cleanup Shortcut" }));
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Cleanup Shortcut" }), {
    key: "F8", code: "F8", ctrlKey: true, altKey: true,
  });
  fireEvent.click(screen.getByRole("tab", { name: "General" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  const expected = {
    ...defaultPreferences,
    autoThresholdEnabled: true,
    autoThresholdPercent: 78,
    autoIntervalEnabled: true,
    autoIntervalMinutes: 120,
    cleanupRegions: defaultPreferences.cleanupRegions.filter((region) => region !== "workingSet"),
    hotkeyEnabled: true,
    hotkey: "Ctrl+Alt+F8",
  };
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith(expected));
  expect((await backend.bootstrap()).preferences).toEqual(expected);
});

it("shows how an unelevated app enables automation through the approved helper session", async () => {
  await setup({ ...defaultPreferences, autoIntervalEnabled: true });
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  expect(screen.getByText(
    "Automatic cleanup uses the administrator session approved by your first manual cleanup.",
  )).toBeVisible();
  expect(screen.queryByText(/Paused/)).not.toBeInTheDocument();
});

it("rejects automatic cleanup without regions and focuses the correct page", async () => {
  const { save } = await setup({ ...defaultPreferences, cleanupRegions: [] });
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(screen.getByRole("switch", { name: "Clean Every" }));
  fireEvent.click(screen.getByRole("tab", { name: "General" }));
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Select at least one cleanup region");
  expect(screen.getByRole("tab", { name: "Memory" })).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("checkbox", { name: "Working Set" })).toHaveFocus();
  expect(save).not.toHaveBeenCalled();
});

it.each([
  { key: "F8", code: "", ctrlKey: true, altKey: true, expected: "Ctrl+Alt+F8" },
  { key: "j", code: "", ctrlKey: true, shiftKey: true, expected: "Ctrl+Shift+J" },
  { key: "1", code: "Unidentified", altKey: true, expected: "Alt+1" },
])("records $expected when the keyboard has no standard physical code", async ({ expected, ...event }) => {
  const { onSaved } = await setup();
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(screen.getByRole("switch", { name: "Enable Cleanup Shortcut" }));
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Cleanup Shortcut" }), event);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(onSaved).toHaveBeenCalledWith({
    ...defaultPreferences,
    hotkeyEnabled: true,
    hotkey: expected,
  }));
});

it("does not record a numpad key as a different global shortcut", async () => {
  await setup();
  fireEvent.click(screen.getByRole("tab", { name: "Memory" }));
  fireEvent.click(screen.getByRole("switch", { name: "Enable Cleanup Shortcut" }));
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Cleanup Shortcut" }), {
    key: "1", code: "Numpad1", ctrlKey: true,
  });
  expect(screen.getByRole("alert")).toHaveTextContent("Use Ctrl, Alt, or Windows");
  fireEvent.keyDown(screen.getByRole("textbox", { name: "Cleanup Shortcut" }), {
    key: "Escape",
  });
  expect(screen.getByRole("textbox", { name: "Cleanup Shortcut" })).toHaveValue("Ctrl + F1");
});
