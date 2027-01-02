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
const blank={name:'',address:'',email:'',mobile:'',globalId:'',monthlyInstallment:''};

export default function Members() {
  const text=useText();

  const people=usePage('/members');
  const remaining=people.data?.capacity?.remaining;
  const capacityError=people.readOnly||!Number.isInteger(remaining)
    ?text('Member quota unavailable. Check again before adding.','सदस्य सीमा उपलब्ध नहीं है। जोड़ने से पहले दोबारा जाँचें।')
    :remaining<=0?text('Member quota reached.','सदस्य सीमा पूरी हो गई है।'):'';
  const members=people.data?.members || [];
  const [form, setForm] = useState(blank);
  const [lookup,setLookup]=useState('idle');
  const [challenge,setChallenge]=useState(null);
  const pending=challenge?.status==='pending';
  async function request(action){
    if(submitting.current)return;
    submitting.current=true;setSaving(true);setFormError('');
    try{
      const {data}=await api.post('/members/'+action,{mobile:form.mobile,
        monthlyInstallment:form.monthlyInstallment,request:challenge?.request});
      if(action==='lookup')setLookup('accepted');
      else if(action==='cancel'){setChallenge(null);setLookup('idle')}
      else if(action==='send')setChallenge(data);
      else {
        setChallenge(prev=>({...prev,...data}));
        if(data.status==='accepted')void people.refetch();
      }
    }catch(e){setFormError(e.response?.data?.message||'Request unavailable. Check your connection.')}
    finally{submitting.current=false;setSaving(false)}
  }
  useEffect(()=>{
    if(!pending)return;
    const timer=setTimeout(()=>{setChallenge(r=>({...r,status:'expired'}))},
      Math.max(0,Date.parse(challenge.expires)-Date.now()));
    return ()=>clearTimeout(timer);
  },[challenge,pending]);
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
    setChallenge(null);
    setLookup('idle');
    setForm(blank);
    setEditing(null);
    setShowForm(false);
    setFormError('');
  }


  // Save Member
  async function save(e) {
    e.preventDefault();
    if (submitting.current||(!editing&&capacityError)) return;
    submitting.current=true;
    setSaving(true);
    try{
      if(editing)await api.put('/members/'+editing,{monthlyInstallment:form.monthlyInstallment});
      else return;
      setNotice(editing?'Installment updated.':'Membership verified. Member added.');
      closeForm();
      void people.refetch();
    }catch(e){setFormError(e.response?.data?.message||'Unable to save. Check the profile consent and capacity.')}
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

      {/* Error Message */}
      {people.isError&&!people.data&&<p role="alert"><Label en="Unable to load members"/></p>}
      {people.data&&people.readOnly&&<small><Label en="Last saved members" hi="सहेजी गई सदस्य सूची"/></small>}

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
            {!editing&&<><Field label="Registered Mobile Number" type="tel" required value={form.mobile} disabled={saving||pending}
              onChange={e=>{setLookup('idle');setChallenge(null);setForm({...blank,mobile:e.target.value})}}/>
              <button type="button" disabled={saving||pending||!form.mobile} onClick={()=>request('lookup')}>Search User</button></>}
            {!editing&&capacityError&&<div role="status">{capacityError}{' '}
              <button type="button" disabled={people.isFetching} onClick={()=>void people.refetch()}>
                <Label en="Check again"/>
              </button>
            </div>}
            {!editing&&lookup==='accepted'&&<small>Only an eligible account can receive the request. Check status after consent to see the user’s details.</small>}
            <label className="field">Monthly Installment Amount (₹)
              <input required type="number" disabled={saving||pending} min={editing?'0':'0.01'} step="0.01" value={form.monthlyInstallment}
                onChange={e=>setForm({...form,monthlyInstallment:e.target.value})}/>
            </label>
            {!editing&&lookup==='accepted'&&<>
              {!pending&&challenge?.status!=='accepted'&&<button type="button" className="primary" disabled={saving||!!capacityError||!(Number(form.monthlyInstallment)>0)} onClick={()=>request('send')}>Create invitation</button>}
              {challenge&&<span role="status">Membership · {challenge.status}</span>}
              {challenge?.profile&&<span style={{overflowWrap:'anywhere'}}>{challenge.profile.name} · {challenge.profile.globalId}</span>}
              {pending&&<>
                <button type="button" disabled={saving} onClick={()=>request('status')}>Check status</button>
                <button type="button" disabled={saving} onClick={()=>request('cancel')}>Cancel request / change details</button>
              </>}
            </>}
            {formError&&<p role="alert">{formError}</p>}
            {editing&&<button disabled={saving} className="primary">Save installment</button>}
          </form>
        </Modal>
      )}
    </div>
  );
}
