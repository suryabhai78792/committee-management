import {Label,useText} from '../components/Language';
import {usePage} from '../services/queryKeys';
import MemberFinance from './MemberFinance';
import {useRef} from 'react';

import { useEffect, useState } from 'react';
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
  const text=useText();

  const people=usePage('/members');
  const members=people.data?.members || [];
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [menu, setMenu] = useState(null);
  const hold=useRef();
  useEffect(()=>()=>clearTimeout(hold.current),[]);
  const [detailId,setDetail]=useState(null);
  const detail=usePage('/members/'+detailId,{},Boolean(detailId)).data;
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


  useEffect(()=>{if(people.isError) setError('Unable to load members')},[people.isError]);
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

        if (confirm(text(`Delete ${m.name}?`,`${m.name} को हटाएँ?`))) {

          await api.delete('/members/' + m.id);


        }
      }

      if (type === 'Active / Deactive') {

        await api.put('/members/' + m.id, {
          active: !m.active
        });


      }

      if (type === 'Member Details') {

        setDetail(m.id);
      }

    } catch (e) {

      setError(
        e.response?.data?.message ||
        'Action failed'
      );
    }
  }

  return (

    detail?<MemberFinance detail={detail} close={()=>setDetail(null)}/>:<div className="stack">

      {/* Page Header */}

      <div className="page-title">

        <div>
          <small><Label en="Committee members"/></small>
          <h2><Label en="Members"/></h2>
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
          <Plus /> <Label en="Add member"/>
        </button>

      </div>

      {/* Error Message */}

      {error && (
        <p className="error"><Label en={error}/></p>
      )}

      {/* Members List */}
      {notice && <p role="status"><Label en={notice}/></p>}

      {members.map(m => (

        <div className="member-row" key={m.id}
          onContextMenu={e=>{e.preventDefault();setMenu(m.id)}}
          onPointerDown={e=>{if(e.pointerType==='touch')hold.current=setTimeout(()=>setMenu(m.id),550)}}
          onPointerMove={()=>clearTimeout(hold.current)}
          onPointerUp={()=>clearTimeout(hold.current)}
          onPointerCancel={()=>clearTimeout(hold.current)}>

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
            <Label en={m.active ? 'Active' : 'Inactive'}/>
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
                  'Member Details'
                ].map(x => (

                  <button
                    key={x}
                    onClick={() => action(x, m)}
                  >
                    <Label en={x}/>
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
          <Label en="No members yet. Add your first member."/>
        </div>

      )}

      {/* Add / Edit Modal */}

      {showForm && (

        <Modal
          title={resetting ? 'Reset Password' : editing ? 'Edit member' : 'Add new member'}
          close={() => { if (!saving) closeForm(); }}
        >

          <form className="stack" onSubmit={save}>

            {resetting && <p><Label hi="पासवर्ड बदलें" en="Reset the password for"/> <b>{form.name}</b> ({form.username}).
              <Label hi="इस सदस्य के सभी सक्रिय सत्र बंद हो जाएँगे।" en="All existing sessions for this member will be signed out."/></p>}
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
              <small><Label en="Use at least 8 characters and at most 72 UTF-8 bytes."/>
                {!resetting && ' Changing the password signs this member out on all devices.'}</small>
            </>}
            {formError && <p className="error" role="alert">{formError}</p>}
            <button className="primary" disabled={saving}>
              <Label en={saving ? 'Saving…' : resetting ? 'Reset Password' : 'Save member'}/>
            </button>

          </form>

        </Modal>

      )}


    </div>
  );
}
