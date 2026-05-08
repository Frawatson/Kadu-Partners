/**
 * Settings — Team — Figma 1591:9410 + 1592:10189.
 *
 * Placeholder. PR-9B replaces this with the team list + invite dialog
 * + role / remove flows.
 */

export function SettingsTeamPage() {
  return (
    <section
      className="flex min-h-[200px] flex-col gap-2 rounded-[8px] bg-white p-6"
      aria-labelledby="settings-team-title"
    >
      <h2
        id="settings-team-title"
        className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text"
      >
        Team management
      </h2>
      <p className="font-geist text-[14px] text-kadu-description">
        Invite team members, assign roles, and remove access. Coming soon.
      </p>
    </section>
  );
}
