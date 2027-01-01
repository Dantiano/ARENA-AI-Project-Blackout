import { useMemo, useState } from 'react';
import { Crosshair, ChevronDown, ChevronUp, Save, ArrowLeft, Eye } from 'lucide-react';
import {
  ATTACHMENT_CATALOG,
  ATTACHMENT_SLOT_ORDER,
  previewStats,
  saveLoadout,
  loadoutForWeapon,
  type AttachmentSlot,
  type Loadout,
} from '../game/weaponLoadout';
import { WEAPON_SPECS } from '../game/weapons';
import type { WeaponId } from '../game/types';

interface GunsmithScreenProps {
  weaponId: WeaponId;
  onConfirm: (weaponId: WeaponId, loadout: Loadout) => void;
  onBack: () => void;
}

const SLOT_LABELS: Record<AttachmentSlot, string> = {
  muzzle: 'Muzzle',
  barrel: 'Barrel',
  optic: 'Optic',
  stock: 'Stock',
  perk: 'Perk',
  laser: 'Laser',
  underbarrel: 'Underbarrel',
  ammunition: 'Ammunition',
  rearGrip: 'Rear Grip',
};

export function GunsmithScreen({ weaponId, onConfirm, onBack }: GunsmithScreenProps) {
  const spec = WEAPON_SPECS[weaponId];
  const [loadout, setLoadout] = useState<Loadout>(() => ({ ...loadoutForWeapon(weaponId) }));
  const [openSlot, setOpenSlot] = useState<AttachmentSlot | null>(null);

  const stats = useMemo(() => previewStats(spec, loadout), [spec, loadout]);

  const attachmentsForSlot = (slot: AttachmentSlot) =>
    ATTACHMENT_CATALOG.filter((a) => a.slot === slot);

  const handleEquip = (slot: AttachmentSlot, attachmentId: string | undefined) => {
    setLoadout((prev) => {
      const next = { ...prev };
      if (attachmentId) next[slot] = attachmentId;
      else delete next[slot];
      return next;
    });
  };

  const handleConfirm = () => {
    saveLoadout(weaponId, loadout);
    onConfirm(weaponId, loadout);
  };

  const statBars: Array<{ label: string; value: number; max: number; suffix?: string }> = [
    { label: 'Damage', value: stats.damage, max: 140, suffix: '' },
    { label: 'Accuracy', value: stats.accuracy, max: 250, suffix: '' },
    { label: 'Fire Rate', value: stats.fireRate, max: 900, suffix: ' RPM' },
    { label: 'Range', value: stats.range, max: 220, suffix: 'm' },
    { label: 'Mobility', value: stats.mobility, max: 120, suffix: '%' },
    { label: 'Control', value: stats.control, max: 120, suffix: '' },
  ];

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #131a1f 0%, #0e1418 40%, #1a2218 70%, #0e1418 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gunsmith-title"
    >
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[rgba(255,255,255,0.08)] bg-[rgba(9,12,15,0.6)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 border border-[rgba(255,255,255,0.2)] text-[#e6e9ec] hover:bg-[rgba(255,255,255,0.08)] cursor-pointer"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#d6912d]">
              Gunsmith · Setor Blackout
            </p>
            <h2
              id="gunsmith-title"
              className="font-display text-2xl font-bold text-[#f0f2f4] leading-tight"
            >
              {spec.name}
            </h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 font-mono-tabular text-xs text-[#aeb7bf]">
            <Eye className="w-4 h-4 text-[#d6912d]" />
            <span>{spec.caliber}</span>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#111417] bg-[#e09c38] hover:bg-[#ecad4f] transition-colors cursor-pointer"
            style={{ clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))' }}
          >
            <Save className="w-4 h-4" />
            Equipar
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Attachment slots */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 order-2 lg:order-1">
          <p className="font-mono-tabular text-xs text-[#d6dde3] mb-3 uppercase tracking-wider">
            Attachments
          </p>
          {ATTACHMENT_SLOT_ORDER.map((slot) => {
            const equipped = loadout[slot];
            const equippedSpec = equipped ? ATTACHMENT_CATALOG.find((a) => a.id === equipped) : null;
            const isOpen = openSlot === slot;
            const options = attachmentsForSlot(slot);

            return (
              <div
                key={slot}
                className="border border-[rgba(255,255,255,0.12)] bg-[rgba(14,20,24,0.72)]"
              >
                <button
                  type="button"
                  onClick={() => setOpenSlot(isOpen ? null : slot)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left cursor-pointer hover:bg-[rgba(255,255,255,0.04)]"
                  aria-expanded={isOpen}
                >
                  <div className="flex items-center gap-3">
                    <Crosshair className="w-4 h-4 text-[#d6912d]" />
                    <div>
                      <p className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#8a949e]">
                        {SLOT_LABELS[slot]}
                      </p>
                      <p className="font-mono-tabular text-sm text-[#e6e9ec]">
                        {equippedSpec?.name ?? '—'}
                      </p>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#aeb7bf]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#aeb7bf]" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-[rgba(255,255,255,0.08)] p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => handleEquip(slot, undefined)}
                      className={`w-full text-left px-3 py-2 font-mono-tabular text-xs cursor-pointer transition-colors ${
                        !equipped
                          ? 'bg-[rgba(224,156,56,0.18)] text-[#f5c273]'
                          : 'text-[#8a949e] hover:bg-[rgba(255,255,255,0.06)]'
                      }`}
                    >
                      — None —
                    </button>
                    {options.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => handleEquip(slot, att.id)}
                        className={`w-full text-left px-3 py-2 font-mono-tabular text-xs cursor-pointer transition-colors ${
                          equipped === att.id
                            ? 'bg-[rgba(224,156,56,0.18)] text-[#f5c273]'
                            : 'text-[#c6cdd4] hover:bg-[rgba(255,255,255,0.06)]'
                        }`}
                      >
                        {att.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right: Weapon preview + stats */}
        <div
          className="w-full lg:w-80 p-4 order-1 lg:order-2 border-l border-[rgba(255,255,255,0.08)] bg-[rgba(9,12,15,0.72)] overflow-y-auto"
          aria-label="Estatísticas da arma"
        >
          {/* Weapon silhouette placeholder */}
          <div
            className="h-40 rounded-sm border border-[rgba(255,255,255,0.1)] mb-4 flex items-center justify-center"
            style={{
              background:
                'linear-gradient(135deg, rgba(30,38,44,0.8) 0%, rgba(20,26,30,0.9) 50%, rgba(30,38,44,0.8) 100%)',
            }}
          >
            <div className="text-center">
              <p className="font-mono-tabular text-3xl font-bold text-[#e09c38] tracking-widest">
                {spec.shortName}
              </p>
              <p className="font-mono-tabular text-[10px] text-[#8a949e] mt-1 uppercase tracking-wider">
                {spec.role}
              </p>
            </div>
          </div>

          <p className="font-mono-tabular text-xs text-[#d6dde3] mb-3 uppercase tracking-wider">
            Stats
          </p>
          <div className="space-y-3">
            {statBars.map((bar) => {
              const pct = Math.min(100, (bar.value / bar.max) * 100);
              return (
                <div key={bar.label}>
                  <div className="flex items-center justify-between font-mono-tabular text-xs mb-1">
                    <span className="text-[#8a949e]">{bar.label}</span>
                    <span className="text-[#e09c38] font-semibold">
                      {bar.value}
                      {bar.suffix}
                    </span>
                  </div>
                  <div className="h-1.5 bg-[rgba(255,255,255,0.08)] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #e09c38 0%, #f5c273 100%)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Attachment count */}
          <div className="mt-5 pt-4 border-t border-[rgba(255,255,255,0.08)] flex items-center justify-between font-mono-tabular text-xs">
            <span className="text-[#8a949e]">Attachments equipados</span>
            <span className="text-[#e09c38] font-bold">
              {Object.values(loadout).filter(Boolean).length} / {ATTACHMENT_SLOT_ORDER.length}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
