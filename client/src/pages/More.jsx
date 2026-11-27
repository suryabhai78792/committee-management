import{useEffect,useState}from'react';import api from'../services/api';import{Download,Settings,History}from'lucide-react';
export function DownloadPage(){return <div className="card stack"><h2>Download records</h2><p>Export the financial records available to your account as a CSV file.</p><a className="primary link-button" href={`${import.meta.env.VITE_API_URL||'http://localhost:5000/api'}/downloads/records`} onClick={e=>{e.preventDefault();api.get('/downloads/records',{responseType:'blob'}).then(r=>{const u=URL.createObjectURL(r.data),a=document.createElement('a');a.href=u;a.download='committee-records.csv';a.click();URL.revokeObjectURL(u)})}}> <Download size={18}/> Download CSV</a></div>}

export function SettingsPage() {
  const [name, setName] = useState('');
  const [rate, setRate] = useState('2');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [history, setHistory] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  function toDateInput(value) {
    const d = new Date(value);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  useEffect(() => {
    async function loadSettings() {
      try {
        const r = await api.get('/committee');
        const committee = r.data.committee;

        setName(committee.name || '');
        setRate(String(committee.monthlyInterestRate ?? 2));

        const entries = committee.interestRateHistory || [];
        setHistory(entries);

        const latest = [...entries].sort(
          (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)
        )[0];

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const nextDate = latest
          ? new Date(new Date(latest.effectiveFrom).getTime() + 86400000)
          : tomorrow;

        if (nextDate < tomorrow) {
          setEffectiveDate(toDateInput(tomorrow));
        } else {
          setEffectiveDate(toDateInput(nextDate));
        }
      } catch (e) {
        setError(e.response?.data?.message || 'Could not load settings');
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  async function save(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    setSaving(true);

    try {
      const payload = { name };

      const currentRate = history.length
        ? Number(
            [...history].sort(
              (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)
            )[0].rate
          )
        : 2;

      if (Number(rate) !== currentRate) {
        if (rate === '' || !Number.isFinite(Number(rate)) || Number(rate) < 0) {
          setError('Please enter a valid interest rate');
          setSaving(false);
          return;
        }

        if (!effectiveDate) {
          setError('Please select an effective date');
          setSaving(false);
          return;
        }

        payload.monthlyInterestRate = Number(rate);
        payload.interestRateEffectiveFrom = effectiveDate;
      }

      const r = await api.put('/committee', payload);
      const committee = r.data.committee;

      setName(committee.name || '');
      setRate(String(committee.monthlyInterestRate ?? 2));
      setHistory(committee.interestRateHistory || []);
      setMsg('Settings saved successfully');
    } catch (e) {
      setError(e.response?.data?.message || 'Could not save settings');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="card">Loading settings...</div>;
  }

  const latestEntry = [...history].sort(
    (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)
  )[0];

  return (
    <form className="card stack" onSubmit={save}>
      <h2>Settings</h2>

      <label className="field">
        <span>Committee name</span>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
      </label>

      <div className="my-4 h-px w-full bg-gray-200 dark:bg-gray-700"></div>

      <h3>Monthly Interest Settings</h3>

      <p className="muted">
        Current recorded rate: {latestEntry?.rate ?? 2}% per month
      </p>

      <label className="field">
        <span>New monthly interest rate (%)</span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={rate}
          onChange={e => setRate(e.target.value)}
          required
        />
      </label>

      <label className="field">
        <span>New rate effective from</span>
        <input
          type="date"
          value={effectiveDate}
          onChange={e => setEffectiveDate(e.target.value)}
          required
        />
      </label>

      <p className="muted">
        The new rate will be recorded with its effective date.
        Previously recorded interest entries will not be changed.
      </p>

      <button className="primary" disabled={saving}>
        {saving ? 'Saving...' : 'Save settings'}
      </button>

      {msg && <p className="notice">{msg}</p>}
      {error && <p className="error">{error}</p>}

      <div className="my-4 h-px w-full bg-gray-200 dark:bg-gray-700"></div>

      <h3>Interest Rate History</h3>

      {history.length === 0 ? (
        <p className="muted">No interest rate history available.</p>
      ) : (
        [...history]
          .sort(
            (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)
          )
          .map((item, index) => (
            <div className="metric" key={`${item.effectiveFrom}-${index}`}>
              <span>
                {new Date(item.effectiveFrom).toLocaleDateString('en-IN')}
              </span>
              <b>{item.rate}% per month</b>
            </div>
          ))
      )}
    </form>
  );
}

export function ActivityPage(){const[data,setData]=useState([]);useEffect(()=>{api.get('/history').then(r=>setData(r.data.activity||r.data.transactions||[]))},[]);return <div className="stack"><h2>Activity history</h2>{data.map(x=><div className="card" key={x._id}><b>{x.action||x.type}</b><p>{x.description||JSON.stringify(x.details||{})}</p><small>{new Date(x.createdAt||x.effectiveAt).toLocaleString()}</small></div>)}{!data.length&&<div className="card">No history available yet.</div>}</div>}
