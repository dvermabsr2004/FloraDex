import { PlantNetMatch } from '../types/plant';

interface PlantNetMatchesSectionProps {
  matches?: PlantNetMatch[] | null;
}

export function PlantNetMatchesSection({ matches }: PlantNetMatchesSectionProps) {
  if (!matches || matches.length === 0) return null;

  return (
    <section className="rounded-2xl bg-jungle-bg/65 border border-jungle-border p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-title text-[14px] font-extrabold uppercase tracking-wider text-jungle-sage">
          Possible matches
        </h3>
        <span className="text-[11px] font-bold text-jungle-muted">
          Powered by Pl@ntNet
        </span>
      </div>

      <div className="flex flex-col gap-3">
        {matches.slice(0, 3).map((match, idx) => {
          const percent = Math.round(match.score * 100);
          const primaryName = match.common_names[0] || match.scientific_name;
          const taxonomy = [match.family, match.genus].filter(Boolean).join(' · ');

          return (
            <div
              key={`${match.scientific_name}-${idx}`}
              className="rounded-xl bg-jungle-card/80 border border-jungle-border/70 p-3 flex flex-col gap-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-headline text-[16px] font-bold text-jungle-text truncate">
                    {primaryName}
                  </p>
                  <p className="text-[12px] italic text-jungle-muted truncate">
                    {match.scientific_name}
                    {taxonomy ? ` · ${taxonomy}` : ''}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-jungle-gold/15 border border-jungle-border-gold text-jungle-gold-light text-[12px] font-extrabold tabular-nums shrink-0">
                  {percent}%
                </span>
              </div>

              {match.images.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {match.images.slice(0, 3).map((img, imgIdx) => {
                    const credit = [img.author, img.license].filter(Boolean).join(' · ');
                    return (
                      <figure
                        key={`${img.url}-${imgIdx}`}
                        className="flex flex-col gap-1 min-w-0"
                      >
                        <img
                          src={img.url}
                          alt={primaryName}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="w-full aspect-square rounded-lg object-cover bg-jungle-bg border border-jungle-border/60"
                        />
                        {credit && (
                          <figcaption className="text-[10px] text-jungle-muted truncate">
                            {credit}
                          </figcaption>
                        )}
                      </figure>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
