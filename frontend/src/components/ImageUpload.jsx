import React, { useRef, useState } from "react";
import { api, formatError } from "@/lib/api";
import { Upload, X, Loader2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";

/**
 * ImageUpload supports both single (cover/logo) and multi (gallery) modes.
 * - `value` = string URL (single) or array of URLs (multi)
 * - `onChange(nextValue)` is called with the updated value
 * - `multi` true = gallery
 */
export const ImageUpload = ({ value, onChange, multi = false, label, testid }) => {
    const inputRef = useRef(null);
    const [busy, setBusy] = useState(false);

    const handleFiles = async (files) => {
        if (!files || !files.length) return;
        setBusy(true);
        try {
            const uploaded = [];
            for (const file of files) {
                const fd = new FormData();
                fd.append("file", file);
                const r = await api.post("/uploads/image", fd, { headers: { "Content-Type": "multipart/form-data" } });
                // Prefer relative_url joined with REACT_APP_BACKEND_URL so it matches the public origin
                const url = r.data.relative_url
                    ? `${process.env.REACT_APP_BACKEND_URL}${r.data.relative_url}`
                    : r.data.url;
                uploaded.push(url);
            }
            if (multi) onChange([...(value || []), ...uploaded]);
            else onChange(uploaded[0]);
            toast.success(`Uploaded ${uploaded.length} image${uploaded.length > 1 ? "s" : ""}`);
        } catch (e) {
            toast.error(formatError(e));
        } finally {
            setBusy(false);
            if (inputRef.current) inputRef.current.value = "";
        }
    };

    const removeOne = (idx) => {
        if (multi) onChange(value.filter((_, i) => i !== idx));
        else onChange("");
    };

    const imgs = multi ? (value || []) : (value ? [value] : []);

    return (
        <div>
            {label && <label className="block text-xs uppercase tracking-[0.15em] text-[#5C5C5C] font-semibold mb-2">{label}</label>}

            {imgs.length > 0 && (
                <div className={`grid gap-2 mb-3 ${multi ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-1"}`}>
                    {imgs.map((src, i) => (
                        <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-[#E8E4DB] bg-[#F3F0EA] group">
                            <img src={src} alt="" className="w-full h-full object-cover" />
                            <button
                                type="button"
                                onClick={() => removeOne(i)}
                                data-testid={`${testid}-remove-${i}`}
                                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/60 hover:bg-red-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy || (!multi && imgs.length >= 1)}
                data-testid={testid}
                className="w-full border-2 border-dashed border-[#E8E4DB] hover:border-[#1E3F20] rounded-xl py-6 px-4 flex flex-col items-center justify-center gap-2 text-[#5C5C5C] hover:text-[#1E3F20] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {busy ? (
                    <><Loader2 className="w-5 h-5 animate-spin" /><span className="text-sm">Uploading…</span></>
                ) : (
                    <>
                        <Upload className="w-5 h-5" />
                        <span className="text-sm font-medium">{multi ? "Add gallery images" : (imgs.length >= 1 ? "Replace image (remove first)" : "Upload image")}</span>
                        <span className="text-xs text-[#5C5C5C]">JPG, PNG, WEBP · max 5 MB</span>
                    </>
                )}
            </button>
            <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple={multi}
                hidden
                onChange={(e) => handleFiles(Array.from(e.target.files))}
            />
        </div>
    );
};
