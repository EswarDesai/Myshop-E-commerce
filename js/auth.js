const DEMO_OTP_MODE = true;
let generatedDemoOtp = '';
let demoOtpExpiresAt = 0;

function switchTab(mode) {
  const isUser = mode === 'user';
  document.getElementById('user-panel').classList.toggle('hidden', !isUser);
  document.getElementById('admin-panel').classList.toggle('hidden', isUser);
  document.getElementById('tab-user').className = isUser
    ? 'py-2 rounded-lg text-sm font-semibold bg-white shadow text-indigo-600'
    : 'py-2 rounded-lg text-sm font-semibold text-gray-600';
  document.getElementById('tab-admin').className = !isUser
    ? 'py-2 rounded-lg text-sm font-semibold bg-white shadow text-indigo-600'
    : 'py-2 rounded-lg text-sm font-semibold text-gray-600';
  setStatus('');
}

function setStatus(text, isError = false) {
  const el = document.getElementById('status-msg');
  el.textContent = text;
  el.className = `text-sm mt-4 text-center ${isError ? 'text-red-600 font-medium' : 'text-gray-600'}`;
}

async function sendOtp() {
  const phone = document.getElementById('phone-input').value.trim();
  if (!/^\+\d{8,15}$/.test(phone)) {
    return setStatus('Use full format like +919876543210', true);
  }

  if (DEMO_OTP_MODE) {
    generatedDemoOtp = String(Math.floor(100000 + Math.random() * 900000));
    demoOtpExpiresAt = Date.now() + 5 * 60 * 1000;
    document.getElementById('otp-box').classList.remove('hidden');
    return setStatus(`Demo OTP (valid 5 min): ${generatedDemoOtp}`);
  }

  setStatus('Sending OTP...');
  const { error } = await supabaseClient.auth.signInWithOtp({ phone });
  if (error) return setStatus(error.message, true);
  document.getElementById('otp-box').classList.remove('hidden');
  setStatus('OTP sent via SMS. Enter the 6-digit code.');
}

async function verifyOtp() {
  const phone = document.getElementById('phone-input').value.trim();
  const token = document.getElementById('otp-input').value.trim();

  if (DEMO_OTP_MODE) {
    if (Date.now() > demoOtpExpiresAt) {
      return setStatus('Demo OTP expired. Click Send OTP again.', true);
    }
    if (token !== generatedDemoOtp) {
      return setStatus('Invalid OTP. Check the code shown above.', true);
    }
    localStorage.setItem('myshop_customer_phone', phone);
    window.location.href = 'index.html';
    return;
  }

  setStatus('Verifying OTP...');
  const { error } = await supabaseClient.auth.verifyOtp({ phone, token, type: 'sms' });
  if (error) return setStatus(error.message, true);
  localStorage.setItem('myshop_customer_phone', phone);
  window.location.href = 'index.html';
}

async function adminLogin() {
  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;
  setStatus('Checking admin credentials...');

  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return setStatus(error.message, true);

  const { data: adminRow, error: adminErr } = await supabaseClient
    .from('admin_users')
    .select('email')
    .eq('email', data.user.email)
    .maybeSingle();

  if (adminErr || !adminRow) {
    await supabaseClient.auth.signOut();
    return setStatus('This account is not authorized as an admin.', true);
  }

  window.location.href = 'admin.html';
}