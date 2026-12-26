import {Label,useText} from '../components/Language';
import {usePage} from '../services/queryKeys';
import MemberFinance from './MemberFinance';
import MembershipRequests from '../components/MembershipRequests';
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
const blank={name:'',address:'',email:'',mobile:'',monthlyInstallment:1000};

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
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  function closeForm() {
    setForm(blank);
    setEditing(null);
    setShowForm(false);
    setFormError('');
  }


  useEffect(()=>{if(people.isError) setError('Unable to load members')},[people.isError]);
  // Save Member
  async function save(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try{
      if(editing)await api.put('/members/'+editing,{monthlyInstallment:form.monthlyInstallment});
      else await api.post('/members',form);
      setNotice(editing?'Installment updated.':'If eligible, the new Member will receive an activation link.');
      closeForm();
      void people.refetch();
    }catch(e){setFormError(e.response?.data?.message||'Unable to save. Check the email service and capacity.')}
    finally{setSaving(false)}
  }

  // Member Actions
  async function action(type, m) {

    setMenu(null);
    setNotice('');

    try {

      if(type==='Edit'){
        setEditing(m.id);
        setForm({monthlyInstallment:m.monthlyInstallment});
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
          disabled={!people.data?.capacity?.remaining}
          onClick={() => {
            setNotice('');
            setForm(blank);
            setEditing(null);
            setShowForm(true);
          }}
        >
          <Plus /> <Label en="Invite new Member"/>
        </button>

      </div>

      <MembershipRequests admin capacity={people.data?.capacity}/>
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
          title={editing?'Edit monthly installment':'Invite new Member'}
          close={()=>{if(!saving)closeForm()}}>
          <form className="stack" onSubmit={save}>
            {!editing&&[['name','Full name'],['address','Address'],['email','Email'],['mobile','Mobile number']].map(([k,label])=>
              <Field key={k} label={label} required type={k==='email'?'email':'text'} value={form[k]||''}
                onChange={e=>setForm({...form,[k]:e.target.value})}/>)}
            <label className="field">Monthly installment
              <input required type="number" min="0" step="0.01" value={form.monthlyInstallment}
                onChange={e=>setForm({...form,monthlyInstallment:e.target.value})}/>
            </label>
            {formError&&<p role="alert">{formError}</p>}
            <button disabled={saving} className="primary">{editing?'Save installment':'Send activation link'}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
