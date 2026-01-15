export function ThreePane(props: {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
}) {
  const { left, center, right } = props;

  return (
    <div className="h-full w-full overflow-hidden p-4">
      <div className="grid h-full grid-cols-[320px_1fr_360px] gap-4 overflow-hidden">
        <section className="glass-strong h-full overflow-hidden rounded-[28px]">
          {left}
        </section>

        <section className="glass-strong h-full overflow-hidden rounded-[28px]">
          {center}
        </section>

        <section className="glass-strong h-full overflow-hidden rounded-[28px]">
          {right}
        </section>
      </div>
    </div>
  );
}
