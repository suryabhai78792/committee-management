import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, HandCoins } from 'lucide-react';
import api from '../services/api'; import { money, Modal, Field } from '../components/UI';
export default function Deposit() {
    const today = new Date();
    const [showLoan, setShowLoan] = useState(false);

    const [loanForm, setLoanForm] = useState({
        member: '',
        principal: '',
        note: ''
    });

    const [loanMsg, setLoanMsg] = useState('');
    const [loanSaving, setLoanSaving] = useState(false);

    const [date, setDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1)), [members, setMembers] = useState([]), [rows, setRows] = useState([]), [show, setShow] = useState(false), [form, setForm] = useState({ member: '', monthly: 1000, loan: 0, interest: 0, received: 0, back: 0 }), [msg, setMsg] = useState('');

    const load = async () => {
        try {
            const r = await api.get('/members');

            console.log('MEMBERS API RESPONSE:', r.data);
            console.log('FIRST MEMBER:', r.data.members[0]);
            setMembers(r.data.members || []);

        } catch (error) {
            console.error('MEMBERS LOAD ERROR:', error.response?.data || error);
            setMsg('Could not load members');
        }

        try {
            const r = await api.get('/deposits', {
                params: {
                    year: date.getFullYear(),
                    month: date.getMonth() + 1
                }
            });

            setRows(r.data.deposits || []);

        } catch (error) {
            console.error('DEPOSIT LOAD ERROR:', error.response?.data || error);
            setMsg('Could not load monthly records');
        }
    };

    useEffect(() => {
        load();
    }, [date]);
    const totals = useMemo(() => rows.reduce((a, r) => ({ monthly: a.monthly + r.monthly, loan: a.loan + r.loan, interest: a.interest + r.interest, total: a.total + r.monthly + r.loan + r.interest }), { monthly: 0, loan: 0, interest: 0, total: 0 }), [rows]);

    async function save(e) {
        e.preventDefault();

        if (!form.member) {
            setMsg('Please select a member');
            return;
        }

        const payload = {
            ...form,
            year: Number(date.getFullYear()),
            month: Number(date.getMonth() + 1)
        };

        console.log('FINAL DEPOSIT PAYLOAD:', payload);

        try {
            await api.post('/deposits', payload);
            setShow(false);
            setMsg('Deposit saved');
            load();
        } catch (e) {
            console.error('DEPOSIT ERROR:', e.response?.data || e);
            setMsg(e.response?.data?.message || 'Could not save record');
        }
    }


    async function saveLoan(e) {
        e.preventDefault();

        if (!loanForm.member) {
            setLoanMsg('Please select a member');
            return;
        }

        const amount = Number(loanForm.principal);

        if (!Number.isFinite(amount) || amount <= 0) {
            setLoanMsg('Please enter a valid loan amount');
            return;
        }

        setLoanSaving(true);
        setLoanMsg('');

        try {
            await api.post('/loans', {
                member: loanForm.member,
                principal: amount,
                note: loanForm.note
            });

            setShowLoan(false);
            setLoanMsg('');
            setLoanForm({
                member: '',
                principal: '',
                note: ''
            });

            setMsg('Loan distributed successfully');
        } catch (error) {
            console.error('LOAN ERROR:', error.response?.data || error);
            setLoanMsg(
                error.response?.data?.message || 'Could not distribute loan'
            );
        } finally {
            setLoanSaving(false);
        }
    }


    return <div className="stack">

        <div className="page-title flex flex-col items-start gap-3">

            <div className="relative flex w-full items-center justify-between">
                <small>Monthly register</small>
                <h2 className="absolute left-1/2 -translate-x-1/2">
                    Deposit
                </h2>
                <div className="w-1" />
            </div>

            <div className="flex w-full items-center justify-between">
                {/* Distribute Loan Button */}
                <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md bg-gray-200 px-3 py-1.5 text-xs font-medium text-violet-700 transition hover:bg-gray-300"
                    onClick={() => {
                        if (members.length === 0) {
                            setLoanMsg('No members available');
                            return;
                        }

                        setLoanForm({
                            member: members[0].id,
                            principal: '',
                            note: ''
                        });

                        setLoanMsg('');
                        setShowLoan(true);
                    }}
                >
                    <HandCoins size={15} />
                    Distribute Loan
                </button>

                {/* Add Record Button */}
                <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-md bg-green-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-green-800"
                    onClick={() => {
                        if (members.length === 0) {
                            setMsg('No members available');
                            return;
                        }

                        const firstMemberId = members[0].id;

                        setForm({
                            member: firstMemberId,
                            monthly: 1000,
                            loan: 0,
                            interest: 0,
                            received: 0,
                            back: 0
                        });

                        setShow(true);
                    }}
                >
                    <Plus size={15} />
                    Add record
                </button>
            </div>


        </div><div className="month-bar"><button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() - 1, 1))}><ChevronLeft /></button><b>{date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b><button onClick={() => setDate(new Date(date.getFullYear(), date.getMonth() + 1, 1))}><ChevronRight /></button></div><div className="table-wrap"><table><thead><tr><th>SN</th><th>Name</th><th>Monthly</th><th>Loan</th><th>Interest</th><th>Total</th></tr></thead><tbody>{rows.map((r, i) => <tr key={r._id}><td>{i + 1}</td><td>{r.member?.name}</td><td>{money(r.monthly)}</td><td>{money(r.loan)}</td><td>{money(r.interest)}</td><td>{money(r.monthly + r.loan + r.interest)}</td></tr>)}{!rows.length && <tr><td colSpan="6" className="empty">No records for this month</td></tr>}</tbody><tfoot><tr><th colSpan="2">Total</th><th>{money(totals.monthly)}</th><th>{money(totals.loan)}</th><th>{money(totals.interest)}</th><th>{money(totals.total)}</th></tr></tfoot></table></div><div className="summary-strip"><span>Back <b>{money(rows.reduce((a, r) => a + r.back, 0))}</b></span><span>Received <b>{money(rows.reduce((a, r) => a + r.received, 0))}</b></span><span>Total <b>{money(totals.total)}</b></span></div>{msg && <p className="notice">{msg}</p>}{show && <Modal title="Add monthly record" close={() => setShow(false)}><form onSubmit={save} className="stack"><label className="field"><span>Member</span>
            <select
                required
                value={form.member}
                onChange={e =>
                    setForm(prev => ({
                        ...prev,
                        member: e.target.value
                    }))
                }
            >
                {members.map(m => (
                    <option value={m.id} key={m.id}>
                        {m.name}
                    </option>
                ))}
            </select>

        </label>{['monthly', 'loan', 'interest', 'received', 'back'].map(k => <Field key={k} label={k[0].toUpperCase() + k.slice(1) + ' (₹)'} type="number" min="0" value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} />)}
            <button className="primary"
            >Save record
            </button>

        </form>
        </Modal>}

        {showLoan && (
            <Modal
                title="Distribute Loan"
                close={() => setShowLoan(false)}
            >
                <form
                    className="stack"
                    onSubmit={saveLoan}
                >
                    <label className="field">
                        <span>Select Member</span>
                        <select
                            required
                            value={loanForm.member}
                            onChange={(e) =>
                                setLoanForm({
                                    ...loanForm,
                                    member: e.target.value
                                })
                            }
                        >
                            <option value="">Select Member</option>
                            {members.map((m) => (
                                <option value={m.id} key={m.id}>
                                    {m.name}
                                </option>
                            ))}
                        </select>
                    </label>

                    <Field
                        label="Loan Amount (₹)"
                        type="number"
                        min="1"
                        value={loanForm.principal}
                        onChange={(e) =>
                            setLoanForm({
                                ...loanForm,
                                principal: e.target.value
                            })
                        }
                    />

                    <Field
                        label="Note (Optional)"
                        value={loanForm.note}
                        onChange={(e) =>
                            setLoanForm({
                                ...loanForm,
                                note: e.target.value
                            })
                        }
                    />

                    {loanMsg && <p className="notice">{loanMsg}</p>}

                    <button
                        className="primary"
                        type="submit"
                        disabled={loanSaving}
                    >
                        {loanSaving ? 'Saving...' : 'Distribute Loan'}
                    </button>
                </form>
            </Modal>
        )}
    </div>

}
