// Checks a phone / WhatsApp number and returns it in one standard form (+94771234567).
// Accepts Sri Lankan numbers the way people type them (077 123 4567, 0771234567, 771234567,
// +94 77 123 4567, 0094…) and overseas numbers with a + and country code (+44 7700 900123).
// The same file is used by the server (server/src/utils/phone.js) so both sides agree.

const SL_MOBILE = /^7[0-8]\d{7}$/ // 070–078
const SL_LANDLINE = /^(11|2[1345-7]|3[1-8]|4[157]|5[12457]|6[3567]|81|91)\d{7}$/ // real area codes: 011, 021, 081, 091 …

export function checkPhone(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return { ok: false, error: 'Please enter your WhatsApp number.' }
  if (/[^\d\s()+\-.]/.test(raw)) return { ok: false, error: 'A phone number can only have digits, spaces and a + sign.' }
  if ((raw.match(/\+/g) || []).length > 1 || (raw.includes('+') && !raw.startsWith('+'))) {
    return { ok: false, error: 'Please put the + only at the start, e.g. +94 77 123 4567.' }
  }

  let digits = raw.replace(/\D/g, '')
  let international = raw.startsWith('+')
  if (!international && digits.startsWith('00')) { digits = digits.slice(2); international = true }

  if (!international) {
    if (/^0\d{9}$/.test(digits)) digits = '94' + digits.slice(1) // 0771234567
    else if (/^7\d{8}$/.test(digits)) digits = '94' + digits // 771234567 (mobile without the 0)
    else if (!/^94\d{9}$/.test(digits)) {
      return { ok: false, error: 'Please enter a valid number, e.g. 077 123 4567. For overseas numbers, start with + and the country code.' }
    }
  }

  if (digits.startsWith('94')) {
    const local = digits.slice(2)
    if (local.length !== 9) return { ok: false, error: 'A Sri Lankan number has 10 digits, e.g. 077 123 4567.' }
    if (!SL_MOBILE.test(local) && !SL_LANDLINE.test(local)) {
      return { ok: false, error: 'This is not a valid Sri Lankan number. Mobile numbers start with 070–078.' }
    }
    if (/^\d(\d)\1{6,}$/.test(local)) return { ok: false, error: 'Please enter your real phone number.' } // e.g. 077 777 7777
    return {
      ok: true,
      e164: '+' + digits,
      display: `+94 ${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5)}`,
      mobile: SL_MOBILE.test(local),
    }
  }

  // Overseas: + country code + number, 8–15 digits in total (international standard)
  if (digits.startsWith('0') || digits.length < 8 || digits.length > 15) {
    return { ok: false, error: 'Please enter the full overseas number with its country code, e.g. +44 7700 900123.' }
  }
  if (/^(\d)\1+$/.test(digits.slice(-7))) return { ok: false, error: 'Please enter your real phone number.' }
  return { ok: true, e164: '+' + digits, display: '+' + digits, mobile: true }
}
