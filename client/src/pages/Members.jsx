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
const blank={name:'',address:'',email:'',mobile:'',globalId:'',monthlyInstallment:''};

export default function Members() {
  const text=useText();

  const people=usePage('/members');
  const remaining=people.data?.capacity?.remaining;
  const capacityError=people.isError||!Number.isInteger(remaining)
    ?text('Member quota unavailable. Check again before adding.','सदस्य सीमा उपलब्ध नहीं है। जोड़ने से पहले दोबारा जाँचें।')
    :remaining<=0?text('Member quota reached.','सदस्य सीमा पूरी हो गई है।'):'';
  const members=people.data?.members || [];
  const [form, setForm] = useState(blank);
  const [lookup,setLookup]=useState('idle');
  const [available,setAvailable]=useState(null);
  useEffect(()=>{
    const mobile=form.mobile;
    if(!/^\+?[0-9]{10,15}$/.test(mobile?.replace(/[ ()-]/g,'')))return;
    let active=true;
    const timer=setTimeout(async()=>{
      try{
        const {data}=await api.post('/members/lookup',{mobile});
        if(!active)return;
        if(data.profile)setForm({...blank,...data.profile,mobile});
        setLookup(data.profile?'linked':'new');
      }catch{if(active)setLookup('failed')}
    },350);
    return ()=>{active=false;clearTimeout(timer)};
  },[form.mobile]);
  useEffect(()=>{
    setAvailable(null);
    if(!form.globalId||lookup!=='new')return;
    let active=true;
    const timer=setTimeout(()=>api.post('/members/availability',{globalId:form.globalId})
      .then(({data})=>{if(active)setAvailable(data.available)})
      .catch(()=>{if(active)setAvailable(false)}),400);
    return ()=>{active=false;clearTimeout(timer)};
  },[form.globalId,lookup]);
  const [editing, setEditing] = useState(null);
  const [menu, setMenu] = useState(null);
  const hold=useRef();
  useEffect(()=>()=>clearTimeout(hold.current),[]);
  const [detailId,setDetail]=useState(null);
  const detail=usePage('/members/'+detailId,{},Boolean(detailId)).data;
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting=useRef(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');

  function closeForm() {
    setLookup('idle');
    setForm(blank);
    setEditing(null);
    setShowForm(false);
    setFormError('');
  }


  useEffect(()=>{if(people.isError) setError('Unable to load members')},[people.isError]);
  // Save Member
  async function save(e) {
    e.preventDefault();
    if (submitting.current||(!editing&&capacityError)) return;
    submitting.current=true;
    setSaving(true);
    try{
      if(editing)await api.put('/members/'+editing,{monthlyInstallment:form.monthlyInstallment});
      else if(lookup==='linked')await api.post('/members/link',{globalId:form.globalId,mobile:form.mobile,monthlyInstallment:form.monthlyInstallment});
      else if(lookup==='new'&&available)await api.post('/members',form);
      else return;
      setNotice(editing?'Installment updated.':lookup==='linked'?'Member added.':'If eligible, the new Member will receive an activation link.');
      closeForm();
      void people.refetch();
    }catch(e){setFormError(e.response?.data?.message||'Unable to save. Check the email service and capacity.')}
    finally{submitting.current=false;setSaving(false)}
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
          onClick={() => {
            setNotice('');
            setForm(blank);
            setEditing(null);
            setShowForm(true);
          }}
        >
          <Plus /> <Label en="Add Member"/>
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
            <Label hi={null} en={m.active ? 'Active' : 'Inactive'}/>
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
          title={editing?'Edit monthly installment':'Add Member'}
          close={()=>{if(!submitting.current)closeForm()}}>
          <form className="stack" onSubmit={save}>
            {!editing&&<Field label="Mobile Number" type="tel" required value={form.mobile} disabled={saving}
              onChange={e=>{setLookup('idle');setForm({...blank,mobile:e.target.value})}}/>}
            {!editing&&capacityError&&<div role="status">{capacityError}{' '}
              <button type="button" disabled={people.isFetching} onClick={()=>void people.refetch()}>
                <Label en="Check again"/>
              </button>
            </div>}
            {lookup==='failed'&&<p role="alert">Lookup unavailable. Check your connection and enter the number again.</p>}
            {!editing&&['new','linked'].includes(lookup)&&<>
              <label className="field">Global User ID
                <span style={{display:'flex',alignItems:'center'}}>
                  <input style={{minWidth:0}} required maxLength={64} readOnly={lookup==='linked'}
                    value={form.globalId.replace(/@spiriti\.com$/,'')}
                    onChange={e=>{setAvailable(null);setForm({...form,globalId:e.target.value.trim().toLowerCase().replace(/(@spiriti\.com)+$/,'')})}}/>@spiriti.com
                </span>
              </label>
              {available===false&&<p role="alert">User ID unavailable. Check spelling or choose another ID.</p>}
              {lookup==='new'&&<small>Existing users can share access from Committee Information. Re-enter the number after sharing.</small>}
            </>}
            {!editing&&['new','linked'].includes(lookup)&&[['name','Full name'],['address','Address'],['email','Email']].map(([k,label])=>
              <Field key={k} label={label} readOnly={lookup==='linked'} required type={k==='email'?'email':'text'} value={form[k]||''}
                onChange={e=>setForm({...form,[k]:e.target.value})}/>)}
            <label className="field">Monthly installment
              <input required type="number" min="0" step="0.01" value={form.monthlyInstallment}
                onChange={e=>setForm({...form,monthlyInstallment:e.target.value})}/>
            </label>
            {formError&&<p role="alert">{formError}</p>}
            <button disabled={saving||(!editing&&(!!capacityError||(lookup!=='linked'&&!available)))} className="primary">{editing?'Save installment':'Add Member'}</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
