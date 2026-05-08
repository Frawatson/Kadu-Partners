/**
 * Settings — Notifications — Figma 1592:10605.
 *
 * Placeholder. PR-9C replaces this with the toggle matrix + KaduSwitch
 * primitive.
 */

export function SettingsNotificationsPage() {
  return (
    <section
      className="flex min-h-[200px] flex-col gap-2 rounded-[8px] bg-white p-6"
      aria-labelledby="settings-notifications-title"
    >
      <h2
        id="settings-notifications-title"
        className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text"
      >
        Notification preferences
      </h2>
      <p className="font-geist text-[14px] text-kadu-description">
        Choose which order, payout, and review events ping you by email or SMS.
        Coming soon.
      </p>
    </section>
  );
}
