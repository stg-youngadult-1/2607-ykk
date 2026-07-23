import { useState, useMemo } from 'react'
import {
  createGoogleSheetsService,
  parseServiceAccountCredentials,
  createSheetConfig,
  useGoogleSheets
} from './sheetServices'
import wframe from './assets/wframe.png'
import crown from './assets/crown.png'
import './App.css'

// 모듈 수준에서 서비스 초기화 (환경 변수 누락 시 graceful error)
let sheetsService = null
let serviceError = null

try {
  const credentials = parseServiceAccountCredentials()
  const config = createSheetConfig({
    spreadsheetId: import.meta.env.VITE_SPREADSHEET_ID,
    sheetName: import.meta.env.VITE_SHEET_NAME || 'Sheet1',
    range: 'A1:Z1000'
  })
  sheetsService = createGoogleSheetsService(config, credentials)
} catch (e) {
  serviceError = e.message
}

// ===== 메인 앱 =====

function App() {
  if (!sheetsService) {
    return (
      <div className="config-error">
        <h2>⚠️ 설정 오류</h2>
        <p>Google Sheets 연결을 위한 환경 변수가 필요합니다.</p>
        <p>프로젝트 루트에 <strong>.env</strong> 파일을 만들고 아래 내용을 채워주세요:</p>
        <pre>{`VITE_SERVICE_ACCOUNT_CREDENTIALS='{"type":"service_account","project_id":"...","private_key":"...","client_email":"..."}'
VITE_SPREADSHEET_ID=your-spreadsheet-id
VITE_SHEET_NAME=Sheet1`}</pre>
        {serviceError && <p style={{ color: '#b02a3c', fontSize: '0.82rem', marginTop: '1rem' }}>오류: {serviceError}</p>}
      </div>
    )
  }

  return <MainApp />
}

// ===== 데이터 연동 앱 =====

function MainApp() {
  const [page, setPage] = useState('search') // 'search' | 'result'
  const [inputValue, setInputValue] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)

  const { data, loading } = useGoogleSheets(sheetsService, {
    autoFetch: true,
    refetchInterval: 60000
  })

  // 시트 데이터 파싱: A열=아이이름, B열=기도짝이름, C열=전화번호
  const childList = useMemo(() => {
    if (!data || data.length < 2) return []
    return data.slice(1)
      .map(row => ({
        name: (row[0] || '').trim(),
        partnerName: (row[1] || '').trim(),
        phone: (row[2] || '').trim()
      }))
      .filter(d => d.name)
  }, [data])

  // 입력값 기반 자동완성 목록
  const suggestions = useMemo(() => {
    if (!inputValue.trim() || !showSuggestions) return []
    return childList.filter(d => d.name.includes(inputValue.trim())).slice(0, 5)
  }, [childList, inputValue, showSuggestions])

  const handleSearch = () => {
    const name = inputValue.trim()
    if (!name) {
      setError('아이 이름을 입력해주세요')
      return
    }
    const found = childList.find(d => d.name === name)
    if (!found) {
      setError(`"${name}"을(를) 찾을 수 없어요`)
      return
    }
    setError('')
    setResult(found)
    setPage('result')
  }

  const handleBack = () => {
    setPage('search')
    setInputValue('')
    setResult(null)
    setError('')
  }

  if (page === 'result' && result) {
    return <ResultPage result={result} onBack={handleBack} />
  }

  return (
    <SearchPage
      inputValue={inputValue}
      setInputValue={setInputValue}
      suggestions={suggestions}
      showSuggestions={showSuggestions}
      setShowSuggestions={setShowSuggestions}
      error={error}
      setError={setError}
      loading={loading}
      onSearch={handleSearch}
      onSelectSuggestion={(name) => {
        setInputValue(name)
        setShowSuggestions(false)
      }}
    />
  )
}

// ===== 검색 페이지 =====

function SearchPage({
  inputValue, setInputValue,
  suggestions, showSuggestions, setShowSuggestions,
  error, setError,
  loading,
  onSearch, onSelectSuggestion
}) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') onSearch()
  }

  return (
    <div className="page page1">
      <div className="container">
        <img className="card-frame" src={wframe} alt="" />

        <p className="ykk">
          <span className="ykk-text">YES, KIDS KINGDOM</span>
        </p>

        <h1 className="title">
          우리 아이의<br />
          <span className="highlight">기도짝</span><br />
          전화번호는?
        </h1>

        {loading && (
          <p className="loading-indicator">데이터 불러오는 중…</p>
        )}

        <div className="form">
          <div className="row">
            <span className="row-label">아이 이름</span>
            <div className="input-wrap">
              <input
                type="text"
                value={inputValue}
                onChange={e => {
                  setInputValue(e.target.value)
                  setShowSuggestions(true)
                  setError('')
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onKeyDown={handleKeyDown}
                placeholder="이름 입력"
                autoComplete="off"
                className={error ? 'input-error' : ''}
              />

              {showSuggestions && suggestions.length > 0 && (
                <div className="suggestions">
                  {suggestions.map((s, i) => (
                    <div
                      key={i}
                      className="suggestion-item"
                      onMouseDown={() => onSelectSuggestion(s.name)}
                    >
                      {s.name}
                    </div>
                  ))}
                </div>
              )}

              {error && <p className="error-text">{error}</p>}
            </div>
          </div>
        </div>

        <button
          className="go-btn"
          onClick={onSearch}
          disabled={loading}
        >
          {loading ? '로딩 중…' : 'GO →'}
        </button>

        <p className="bottom-text">
          너희도 우리를 위하여 간구함으로 도우라<br />
          이는 우리가 많은 사람의 기도로 얻은 은사로 말미암아<br />
          많은 사람이 우리를 위하여 감사하게 하려 함이라<br />
          <span className="verse">고린도후서 1장 11절</span>
        </p>
      </div>
    </div>
  )
}

// ===== 결과 페이지 =====

function ResultPage({ result, onBack }) {
  const [toast, setToast] = useState(false)

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(result.phone.replace(/\s/g, ''))
    } catch {
      const el = document.createElement('textarea')
      el.value = result.phone.replace(/\s/g, '')
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }
    setToast(true)
    setTimeout(() => setToast(false), 2000)
  }

  return (
    <div className="page page2">
      <div className="result-frame">

        <img className="card-frame" src={wframe} alt="" />
        <img className="result-crown" src={crown} alt="왕관" />

        <div className="result-content">
          <div className="result-child">
            <p className="result-label">아이 이름</p>
            <div className="result-name">{result.name}</div>
          </div>

          <div className="result-divider" />

          <div>
            <p className="result-label">기도짝 연락처</p>
            {result.partnerName && (
              <div className="result-partner-name">{result.partnerName}</div>
            )}
            <div style={{ position: 'relative' }}>
              <button className="result-phone" onClick={handleCopyPhone}>
                {result.phone}
              </button>
              {toast && <div className="toast">복사되었습니다!</div>}
            </div>
          </div>
        </div>

        <div className="result-actions">
          <button className="retry" onClick={onBack}>← 다시 조회하기</button>
        </div>

        <p className="ykk-result">👑 YES, KIDS KINGDOM ✨</p>

      </div>
    </div>
  )
}

export default App
