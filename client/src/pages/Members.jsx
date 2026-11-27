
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

const blank = {
  name: '',
  mobile: '',
  email: '',
  username: '',
  password: '',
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

    try {

      if (editing) {
        await api.put('/members/' + editing, form);
      } else {
        await api.post('/members', form);
      }

      setForm(blank);
      setEditing(null);
      setShowForm(false);

      await load();

    } catch (e) {
      setError(
        e.response?.data?.message ||
        'Save failed'
      );
    }
  }

  // Member Actions
  async function action(type, m) {

    setMenu(null);

    try {

      if (type === 'Edit') {

        setEditing(m.id);

        setForm({
          ...m,
          password: ''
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
          title={editing ? 'Edit member' : 'Add new member'}
          close={() => {
            setEditing(null);
            setForm(blank);
            setShowForm(false);
          }}
        >

          <form className="stack" onSubmit={save}>

            {[
              ['name', 'Member name'],
              ['mobile', 'Mobile number'],
              ['email', 'Email (optional)'],
              ['username', 'Username'],
              [
                'password',
                editing
                  ? 'New password (optional)'
                  : 'Password'
              ],
              [
                'monthlyInstallment',
                'Monthly installment (₹)'
              ]
            ].map(([k, l]) => (

              <Field
                key={k}
                label={l}
                type={
                  k === 'password'
                    ? 'password'
                    : k === 'monthlyInstallment'
                    ? 'number'
                    : 'text'
                }
                required={
                  ['name', 'username'].includes(k) ||
                  (!editing && k === 'password')
                }
                value={form[k] ?? ''}
                onChange={e =>
                  setForm({
                    ...form,
                    [k]: e.target.value
                  })
                }
              />

            ))}

            <button className="primary">
              Save member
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
