
const DEVICE_KEY = 'committee_device_id';

export function getDeviceId() {
  let deviceId = localStorage.getItem(DEVICE_KEY);

  if (!deviceId) {
    deviceId = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : Array.from(
          globalThis.crypto.getRandomValues(
            new Uint8Array(16)
          ),
          byte => byte.toString(16).padStart(2, '0')
        ).join('');

    localStorage.setItem(DEVICE_KEY, deviceId);
  }

  return deviceId;
}


export function getDeviceName() {
  const ua = navigator.userAgent;

  let platform = 'Unknown Device';
  let browser = 'Browser';

  if (/Android/i.test(ua)) {
    platform = 'Android';
  } else if (/iPhone/i.test(ua)) {
    platform = 'iPhone';
  } else if (/iPad/i.test(ua)) {
    platform = 'iPad';
  } else if (/Windows/i.test(ua)) {
    platform = 'Windows';
  } else if (/Macintosh/i.test(ua)) {
    platform = 'Mac';
  } else if (/Linux/i.test(ua)) {
    platform = 'Linux';
  }

  if (/SamsungBrowser/i.test(ua)) {
    browser = 'Samsung Internet';
  } else if (/Edg/i.test(ua)) {
    browser = 'Microsoft Edge';
  } else if (/Firefox/i.test(ua)) {
    browser = 'Firefox';
  } else if (/Chrome/i.test(ua)) {
    browser = 'Google Chrome';
  } else if (/Safari/i.test(ua)) {
    browser = 'Safari';
  }

  return `${platform} - ${browser}`;
}
