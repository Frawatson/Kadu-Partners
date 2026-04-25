/**
 * Placeholder page — shown for features that haven't been implemented yet.
 */

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="font-geist text-[24px] font-semibold text-[#111827]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 font-geist text-[14px] text-[#6B7280]">
            {description}
          </p>
        )}
      </div>

      <div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-[#E5E7EB] bg-white">
        <p className="font-geist text-[15px] font-medium text-[#111827]">
          Coming soon
        </p>
        <p className="mt-1 font-geist text-[13px] text-[#6B7280]">
          This page will be built out in a future release.
        </p>
      </div>
    </div>
  );
}
