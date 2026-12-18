
import { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  MoreVertical,
  Edit2,
  Trash2,
  Power,
  FileText
} from 'lucide-react';

import api from '../services/api';
import { Modal, Field } from '../components/UI';
import PasswordField from '../components/PasswordField';

const blank = {
  name: '',
  mobile: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
  monthlyInstallment: 1000,
  active: true
};

export default function Members() {

  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [menu, setMenu] = useState(null);
  const [detail, setDetail] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [resetting, setResetting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  function closeForm() {
    setForm(blank);
    setEditing(null);
    setResetting(false);
    setShowForm(false);
    setFormError('');
  }

  // Load Members
  const load = useCallback(async () => {
    try {
      setError('');

      const r = await api.get('/members');

      setMembers(r.data.members || []);

    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Unable to load members'
      );
    }
  }, []);

  // FIXED useEffect
  useEffect(() => {
    load();
  }, [load]);

  // Save Member
  async function save(e) {
    e.preventDefault();
    if (saving) return;
    const { password, confirmPassword, ...profile } = form;
    const changing = editing && (resetting || password || confirmPassword);
    if (changing && password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    if (changing && (!password.trim() || password.length < 8 || new TextEncoder().encode(password).length > 72)) {
      setFormError('Use at least 8 characters and at most 72 UTF-8 bytes.');
      return;
    }
    setSaving(true);
    setFormError('');

    try {

      if (editing) {
        const data = resetting ? {} : profile;
        if (changing) Object.assign(data, { password, confirmPassword });
        await api.put('/members/' + editing, data);
      } else {
        await api.post('/members', { ...profile, password });
      }

      if (changing) setNotice('Password updated. Previous sessions have been signed out.');
      closeForm();
      if (!resetting) await load();

    } catch (e) {
      setFormError(e.response?.status === 404 ? 'Member not found.' :
        changing ? 'Could not confirm the password update. Check the connection and member details.' :
        e.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  // Member Actions
  async function action(type, m) {

    setMenu(null);
    setNotice('');

    try {

      if (type === 'Edit' || type === 'Reset Password') {

        setEditing(m.id);
        setResetting(type === 'Reset Password');

        setForm({
          ...m,
          password: '',
          confirmPassword: ''
        });

        setShowForm(true);
      }

      if (type === 'Delete') {

        if (confirm(`Delete ${m.name}?`)) {

          await api.delete('/members/' + m.id);

          await load();
        }
      }

      if (type === 'Active / Deactive') {

        await api.put('/members/' + m.id, {
          active: !m.active
        });

        await load();
      }

      if (type === 'Properties') {

        const r = await api.get('/members/' + m.id);

        setDetail(r.data);
      }

    } catch (e) {

      setError(
        e.response?.data?.message ||
        'Action failed'
      );
    }
  }

  return (

    <div className="stack">

      {/* Page Header */}

      <div className="page-title">

        <div>
          <small>Committee members</small>
          <h2>Members</h2>
        </div>

        <button
          className="icon-button"
          onClick={() => {
            setNotice('');
            setForm(blank);
            setEditing(null);
            setShowForm(true);
          }}
        >
          <Plus /> Add member
        </button>

      </div>

      {/* Error Message */}

      {error && (
        <p className="error">{error}</p>
      )}

      {/* Members List */}
      {notice && <p role="status">{notice}</p>}

      {members.map(m => (

        <div className="member-row" key={m.id}>

          <div className="avatar">
            {m.name?.[0]?.toUpperCase()}
          </div>

          <div className="member-info">

            <b>{m.name}</b>

            <small>
              {m.mobile || m.username}
            </small>

          </div>

          <span className={
            m.active ? 'status' : 'status off'
          }>
            {m.active ? 'Active' : 'Inactive'}
          </span>

          <div className="menu-holder">

            <button
              aria-label={'Actions for ' + m.name}
              onClick={() =>
                setMenu(menu === m.id ? null : m.id)
              }
            >
              <MoreVertical />
            </button>

            {menu === m.id && (

              <div className="context-menu">

                {[
                  'Edit',
                  'Reset Password',
                  'Delete',
                  'Active / Deactive',
                  'Properties'
                ].map(x => (

                  <button
                    key={x}
                    onClick={() => action(x, m)}
                  >
                    {x}
                  </button>

                ))}

              </div>

            )}

          </div>

        </div>

      ))}

      {/* Empty State */}

      {!members.length && !error && (

        <div className="empty card">
          No members yet. Add your first member.
        </div>

      )}

      {/* Add / Edit Modal */}

      {showForm && (

        <Modal
          title={resetting ? 'Reset Password' : editing ? 'Edit member' : 'Add new member'}
          close={() => { if (!saving) closeForm(); }}
        >

          <form className="stack" onSubmit={save}>

            {resetting && <p>Reset the password for <b>{form.name}</b> ({form.username}).
              All existing sessions for this member will be signed out.</p>}
            {!resetting && [
              ['name', 'Member name'],
              ['mobile', 'Mobile number'],
              ['email', 'Email (optional)'],
              ['username', 'Username'],
              [
                'monthlyInstallment',
                'Monthly installment (₹)'
              ]
            ].map(([k, l]) => (

              <Field
                key={k}
                label={l}
                type={k === 'monthlyInstallment' ? 'number' : 'text'}
                required={['name', 'username'].includes(k)}
                value={form[k] ?? ''}
                onChange={e =>
                  setForm({
                    ...form,
                    [k]: e.target.value
                  })
                }
              />

            ))}

            <PasswordField label={resetting ? 'New Password' : editing ? 'New Password (optional)' : 'Password'}
              required={!editing || resetting || !!form.confirmPassword} minLength={8}
              value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            {editing && (resetting || form.password || form.confirmPassword) && <>
              <PasswordField label="Confirm Password" required value={form.confirmPassword}
                onChange={e => setForm({ ...form, confirmPassword: e.target.value })} />
              <small>Use at least 8 characters and at most 72 UTF-8 bytes.
                {!resetting && ' Changing the password signs this member out on all devices.'}</small>
            </>}
            {formError && <p className="error" role="alert">{formError}</p>}
            <button className="primary" disabled={saving}>
              {saving ? 'Saving…' : resetting ? 'Reset Password' : 'Save member'}
            </button>

          </form>

        </Modal>

      )}

      {/* Member Properties */}

      {detail && (

        <Modal
          title="Member properties"
          close={() => setDetail(null)}
        >

          <h3>{detail.member?.name}</h3>

          <p>
            {detail.member?.mobile} ·
            {detail.member?.email}
          </p>

          <p>
            Monthly installment:
            ₹{detail.member?.monthlyInstallment}
          </p>

          <p>
            Deposit records:
            {detail.deposits?.length ?? 0}
          </p>

          <p>
            Loan records:
            {detail.loans?.length ?? 0}
          </p>

        </Modal>

      )}

    </div>
  );
}
