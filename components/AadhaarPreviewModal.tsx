import React, { useEffect, useState } from "react";
import { toOdiaName } from "../lib/odiaTranslit";

export interface BoothMember {
  id: string;
  name?: string;
  nameOd?: string;
  dob?: string; // DD/MM/YYYY
  gender?: "Male" | "Female" | "Other" | string;
  fatherName?: string;
  fatherNameOd?: string;
  aadhaarNumber: string; // 12 digits
  epicNo?: string;
  photoUrl?: string;
}

function formatAadhaar(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "").slice(0, 12);
  if (digits.length !== 12) return raw || "XXXX XXXX XXXX";
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}

export function AadhaarCard({
  member,
  useDummyAvatar = true,
}: {
  member: BoothMember;
  useDummyAvatar?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [member?.id, member?.photoUrl]);

  const name = member.name?.trim() || "—";
  const odiaName = member.nameOd?.trim() || (name !== "—" ? toOdiaName(name) : "");
  const dob = member.dob?.trim() || "DD/MM/YYYY";
  const rawGender = member.gender?.trim() || "";
  const genderOd =
    rawGender === "Male"
      ? "ପୁରୁଷ"
      : rawGender === "Female"
        ? "ମହିଳା"
        : rawGender === "Third Gender" || rawGender === "Other"
          ? "ତୃତୀୟ ଲିଙ୍ଗ"
          : "";
  const gender = rawGender ? (genderOd ? `${genderOd} / ${rawGender}` : rawGender) : "—";
  const father = member.fatherName?.trim() || "—";
  const odiaFather = member.fatherNameOd?.trim() || (father !== "—" ? toOdiaName(father) : "");
  const epicNo = member.epicNo?.trim() || "—";
  const hasValidPhoto = Boolean(member.photoUrl?.trim()) && !imgFailed;

  return (
    <div className="space-y-2">
      <div className="relative overflow-hidden rounded-xl border border-slate-300 bg-white text-slate-900 shadow-md select-none">
        <img
          src="/aadhaar-bg.png"
          alt="Aadhaar card background"
          className="block w-full h-auto pointer-events-none"
        />

        {/* Government of India (Odia + English) on top strokes */}
        <div className="absolute left-[24%] top-[2.8%] text-[10px] sm:text-xs font-extrabold text-slate-900 leading-none">
          ଭାରତ ସରକାର
        </div>
        <div className="absolute left-[24%] top-[9.8%] text-[9px] sm:text-[11px] font-bold text-slate-900 leading-none">
          Government of India
        </div>

        {/* Member Photo inside left frame (falls back to template dummy avatar when empty) */}
        {(hasValidPhoto || !useDummyAvatar) && (
          <div className="absolute left-[5.5%] top-[24.7%] w-[24.7%] h-[49.7%] rounded-[3px] overflow-hidden bg-white flex items-center justify-center">
            {hasValidPhoto ? (
              <img
                src={member.photoUrl}
                alt={name}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-2xl font-bold text-slate-400">?</span>
            )}
          </div>
        )}

        {/* Details Overlay */}
        <div className="absolute left-[33%] top-[23%] w-[44%] h-[51%] flex flex-col justify-center space-y-0.5 text-slate-900 min-w-0">
          <div className="leading-tight">
            {odiaName && (
              <div className="text-[11px] sm:text-sm font-bold text-slate-950 truncate">
                {odiaName}
              </div>
            )}
            <div className="text-[10px] sm:text-xs font-semibold text-slate-900 truncate">
              {name}
            </div>
          </div>

          <div className="leading-tight">
            {odiaFather && (
              <div className="text-[9px] sm:text-[11px] font-semibold text-slate-900 truncate">
                <span className="text-slate-600 font-normal">ପିତା: </span>
                {odiaFather}
              </div>
            )}
            <div className="text-[9px] sm:text-[11px] font-medium text-slate-800 truncate">
              <span className="text-slate-600 font-normal">S/O: </span>
              {father}
            </div>
          </div>

          <div className="text-[9px] sm:text-[11px] leading-tight">
            <span className="text-slate-600">ଜନ୍ମ ତାରିଖ / DOB: </span>
            <span className="font-medium text-slate-900">{dob}</span>
          </div>

          <div className="text-[9px] sm:text-[11px] leading-tight truncate">
            <span className="text-slate-600">ଲିଙ୍ଗ / Gender: </span>
            <span className="font-medium text-slate-900">{gender}</span>
          </div>
        </div>

        {/* Voter EPIC Number on right side below small human image (right-aligned, expands left) */}
        <div className="absolute right-[4%] top-[44.2%] max-w-[42%] text-right text-xs sm:text-sm font-extrabold font-mono tracking-[0.1em] text-slate-950 leading-none whitespace-nowrap">
          {epicNo}
        </div>

        {/* Aadhaar Number above bottom line */}
        <div className="absolute inset-x-0 top-[77.2%] text-center text-lg sm:text-2xl font-extrabold tracking-[0.16em] leading-none text-slate-950">
          {formatAadhaar(member.aadhaarNumber)}
        </div>

        {/* Bottom Tagline below line */}
        <div className="absolute inset-x-0 bottom-[2.2%] text-center text-base sm:text-xl font-extrabold tracking-wide leading-none text-slate-900">
          ମୋ <span className="text-[#d9232a]">ଆଧାର</span>, ମୋ ପରିଚୟ
        </div>
      </div>
    </div>
  );
}

export function AadhaarPreviewModal({
  member,
  onClose,
  useDummyAvatar = true,
}: {
  member: BoothMember | null;
  onClose: () => void;
  useDummyAvatar?: boolean;
}) {
  if (!member) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b pb-3">
          <h3 className="text-base font-semibold text-slate-900">
            Aadhaar Preview
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
          >
            Close
          </button>
        </div>

        <AadhaarCard member={member} useDummyAvatar={useDummyAvatar} />
      </div>
    </div>
  );
}
