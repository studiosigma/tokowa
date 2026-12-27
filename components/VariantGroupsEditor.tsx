"use client";

import { Plus, Trash2, Layers, MessageSquarePlus, Check } from 'lucide-react';
import {
  ProductVariantGroup,
  ProductVariantOption,
  VARIANT_PRESETS,
} from '@/lib/variants';

interface VariantGroupsEditorProps {
  variants: ProductVariantGroup[];
  allowItemNote: boolean;
  onVariantsChange: (next: ProductVariantGroup[]) => void;
  onAllowItemNoteChange: (next: boolean) => void;
}

export default function VariantGroupsEditor({
  variants,
  allowItemNote,
  onVariantsChange,
  onAllowItemNoteChange,
}: VariantGroupsEditorProps) {
  const hasGroupNamed = (name: string) =>
    variants.some((g) => g.name.trim().toLowerCase() === name.trim().toLowerCase());

  const handleAddPreset = (presetIndex: number) => {
    const preset = VARIANT_PRESETS[presetIndex];
    if (!preset || hasGroupNamed(preset.group.name)) return;
    onVariantsChange([
      ...variants,
      {
        name: preset.group.name,
        required: true,
        options: preset.group.options.map((opt) => ({ ...opt })),
      },
    ]);
  };

  const handleAddEmptyGroup = () => {
    onVariantsChange([
      ...variants,
      {
        name: '',
        required: true,
        options: [
          { label: 'Reguler', price_delta: 0 },
          { label: 'Special', price_delta: 3000 },
        ],
      },
    ]);
  };

  const handleRemoveGroup = (groupIndex: number) => {
    onVariantsChange(variants.filter((_, idx) => idx !== groupIndex));
  };

  const handleUpdateGroupName = (groupIndex: number, name: string) => {
    onVariantsChange(
      variants.map((grp, idx) => (idx === groupIndex ? { ...grp, name } : grp))
    );
  };

  const handleAddOption = (groupIndex: number) => {
    onVariantsChange(
      variants.map((grp, idx) =>
        idx === groupIndex
          ? {
              ...grp,
              options: [...grp.options, { label: '', price_delta: 0 }],
            }
          : grp
      )
    );
  };

  const handleUpdateOption = (
    groupIndex: number,
    optionIndex: number,
    patch: Partial<ProductVariantOption>
  ) => {
    onVariantsChange(
      variants.map((grp, idx) => {
        if (idx !== groupIndex) return grp;
        return {
          ...grp,
          options: grp.options.map((opt, oIdx) =>
            oIdx === optionIndex ? { ...opt, ...patch } : opt
          ),
        };
      })
    );
  };

  const handleRemoveOption = (groupIndex: number, optionIndex: number) => {
    onVariantsChange(
      variants.map((grp, idx) => {
        if (idx !== groupIndex) return grp;
        return {
          ...grp,
          options: grp.options.filter((_, oIdx) => oIdx !== optionIndex),
        };
      })
    );
  };

  return (
    <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200/80 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-black text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-primary-600" />
            Varian Produk &amp; Opsi Menu (Opsional)
          </p>
          <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">
            Pembeli memilih opsi sebelum masuk keranjang. Harga tambahan otomatis dijumlahkan.
          </p>
        </div>
        {variants.length > 0 && (
          <span className="text-[11px] font-black text-primary-700 bg-white border border-emerald-200 px-2.5 py-1 rounded-full">
            {variants.length} Grup Aktif
          </span>
        )}
      </div>

      {/* Preset Quick Buttons */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">
          Preset Cepat (1 Klik):
        </p>
        <div className="flex flex-wrap gap-1.5">
          {VARIANT_PRESETS.map((preset, idx) => {
            const added = hasGroupNamed(preset.group.name);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={added}
                onClick={() => handleAddPreset(idx)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                  added
                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200 cursor-default'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-primary-400 hover:text-primary-700 shadow-xs'
                }`}
              >
                {added ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Variant Group List */}
      {variants.length > 0 && (
        <div className="space-y-3">
          {variants.map((group, gIdx) => (
            <div
              key={gIdx}
              className="bg-white border border-emerald-200/90 rounded-xl p-3 space-y-2.5 shadow-xs"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={group.name}
                  onChange={(e) => handleUpdateGroupName(gIdx, e.target.value)}
                  placeholder="Nama Grup (misal: Ukuran / Tingkat Gula / Topping)"
                  className="flex-1 px-3 py-2 text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:border-primary-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleRemoveGroup(gIdx)}
                  title="Hapus grup varian"
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5 pl-1">
                {group.options.map((opt, oIdx) => (
                  <div key={oIdx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={opt.label}
                      onChange={(e) =>
                        handleUpdateOption(gIdx, oIdx, { label: e.target.value })
                      }
                      placeholder="Nama Opsi (misal: Regular / Large)"
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-medium text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:border-primary-500 outline-none"
                    />
                    <div className="relative w-32 shrink-0">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] font-bold text-gray-400 pointer-events-none">
                        +Rp
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="500"
                        value={opt.price_delta}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          handleUpdateOption(gIdx, oIdx, {
                            price_delta: Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0,
                          });
                        }}
                        placeholder="0"
                        title="Tambahan harga (0 = gratis)"
                        className="w-full pl-9 pr-2 py-1.5 text-xs font-bold text-gray-900 bg-gray-50 border border-gray-200 rounded-lg focus:border-primary-500 outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={group.options.length <= 1}
                      onClick={() => handleRemoveOption(gIdx, oIdx)}
                      title="Hapus opsi"
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-30"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleAddOption(gIdx)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-primary-600 hover:text-primary-700 px-2 py-1 rounded-lg hover:bg-emerald-50 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Pilihan Opsi
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={handleAddEmptyGroup}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-dashed border-emerald-400 text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-bold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Tambah Grup Varian Manual
        </button>

        <label className="inline-flex items-center gap-2 cursor-pointer select-none bg-white px-3 py-1.5 rounded-xl border border-gray-200">
          <input
            type="checkbox"
            checked={allowItemNote}
            onChange={(e) => onAllowItemNoteChange(e.target.checked)}
            className="w-4 h-4 accent-primary-600 rounded"
          />
          <span className="text-xs font-bold text-gray-700 flex items-center gap-1">
            <MessageSquarePlus className="w-3.5 h-3.5 text-primary-600" />
            Izinkan Catatan Per Menu
          </span>
        </label>
      </div>
    </div>
  );
}
