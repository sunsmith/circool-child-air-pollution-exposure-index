import { useState, useRef } from 'react'
import Papa from 'papaparse'

const REQUIRED_COLS = ['neighbourhood', 'latitude', 'longitude', 'avg_monthly_fuel_spend_ngn', 'dependence_band']

function parseFile(file, onDone, onError) {
  Papa.parse(file, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
    complete: (res) => onDone(res.data, res.meta.fields || []),
    error: (err) => onError(err.message),
  })
}

export default function CSVUpload({ onDataLoaded, onClose }) {
  const [dragOver, setDragOver]   = useState(false)
  const [preview, setPreview]     = useState(null)  // { rows, fields, missing }
  const [error, setError]         = useState(null)
  const fileRef = useRef()

  const processData = (rows, fields) => {
    const missing = REQUIRED_COLS.filter(c => !fields.includes(c))
    setPreview({ rows, fields, missing })
    setError(null)
  }

  const handleFile = (file) => {
    if (!file || !file.name.endsWith('.csv')) {
      setError('Please upload a .csv file')
      return
    }
    setError(null); setPreview(null)
    parseFile(file, processData, setError)
  }

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleConfirm = () => {
    if (!preview || preview.missing.length) return
    onDataLoaded(preview.rows)
    onClose()
  }

  // Facility type breakdown for preview
  const typeBreakdown = preview
    ? Object.entries(
        preview.rows.reduce((acc, r) => {
          const t = r.facility_type || 'Unknown'
          acc[t] = (acc[t] || 0) + 1
          return acc
        }, {})
      )
    : []

  return (
    <>
      {/* Modal backdrop */}
      <div className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>

          {/* Header */}
          <div className="bg-navy rounded-t-2xl px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="text-white font-bold text-base">Upload CSV Data</h2>
              <p className="text-white/50 text-xs mt-0.5">Replace demo data with your real facility records</p>
            </div>
            <button onClick={onClose} className="text-white/60 hover:text-white text-xl">✕</button>
          </div>

          <div className="p-6 space-y-4">

            {/* Drop zone */}
            {!preview && (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                  dragOver
                    ? 'border-brand bg-blue-50'
                    : 'border-gray-300 bg-gray-50 hover:border-brand hover:bg-blue-50/30'
                }`}
              >
                <div className="text-4xl mb-3">📂</div>
                <p className="text-sm font-semibold text-navy">Drag & drop your CSV here</p>
                <p className="text-xs text-gray-400 mt-1">or click to browse</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={e => handleFile(e.target.files[0])}
                />
              </div>
            )}

            {/* Required columns reference */}
            {!preview && (
              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Required Columns</p>
                <div className="flex flex-wrap gap-1.5">
                  {REQUIRED_COLS.map(c => (
                    <span key={c} className="text-xs bg-white border border-gray-200 text-navy px-2 py-0.5 rounded font-mono">{c}</span>
                  ))}
                </div>
                <p className="text-xs text-gray-400 mt-2">All other columns from the demo CSV are optional but recognised.</p>
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-sm font-semibold text-red-600 mb-1">⚠ Upload Error</p>
                <p className="text-xs text-red-500">{error}</p>
              </div>
            )}

            {/* Preview */}
            {preview && (
              <div className="space-y-3">
                {/* Missing columns warning */}
                {preview.missing.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <p className="text-sm font-semibold text-red-600 mb-1">Missing required columns</p>
                    <div className="flex flex-wrap gap-1">
                      {preview.missing.map(c => (
                        <span key={c} className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded font-mono">{c}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Valid preview */}
                {preview.missing.length === 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-green-600 font-bold text-lg">✓</span>
                      <div>
                        <p className="text-sm font-bold text-green-700">{preview.rows.length} facilities ready to load</p>
                        <p className="text-xs text-green-600">{preview.fields.length} columns detected · All required columns present</p>
                      </div>
                    </div>
                    {typeBreakdown.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {typeBreakdown.map(([type, count]) => (
                          <span key={type} className="text-xs bg-white border border-green-200 text-navy px-2 py-0.5 rounded">
                            {type}: {count}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* First 3 rows preview */}
                <div className="overflow-auto rounded-lg border border-gray-200 text-xs">
                  <table className="w-full">
                    <thead className="bg-navy text-white text-[10px] uppercase">
                      <tr>
                        {['neighbourhood','facility_type','dependence_band','avg_monthly_fuel_spend_ngn'].map(c => (
                          <th key={c} className="px-3 py-2 text-left font-semibold">{c.replace(/_/g,' ')}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.slice(0,3).map((r, i) => (
                        <tr key={i} className={i%2===0?'bg-white':'bg-gray-50'}>
                          <td className="px-3 py-1.5 font-medium text-navy truncate max-w-[100px]">{r.neighbourhood || '—'}</td>
                          <td className="px-3 py-1.5 text-gray-600">{r.facility_type || '—'}</td>
                          <td className="px-3 py-1.5 text-gray-600">{r.dependence_band || '—'}</td>
                          <td className="px-3 py-1.5 text-right text-gray-700">₦{(r.avg_monthly_fuel_spend_ngn||0).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {preview.rows.length > 3 && (
                    <p className="text-center text-gray-400 text-[10px] py-1">+ {preview.rows.length - 3} more rows</p>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={handleConfirm}
                    disabled={preview.missing.length > 0}
                    className="flex-1 bg-brand text-white font-semibold text-sm py-2.5 rounded-xl hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    Load {preview.rows.length} Facilities
                  </button>
                  <button
                    onClick={() => { setPreview(null); setError(null) }}
                    className="px-4 py-2.5 border border-gray-200 text-gray-500 text-sm rounded-xl hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
