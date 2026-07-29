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
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-[#f0ede8] font-[Yanolja] text-center text-[#566F4B]">
        <h2 className="text-2xl font-extrabold mb-3 text-[#b02a3c]">⚠️ 설정 오류</h2>
        <p className="mb-2 text-[#444] text-sm">Google Sheets 연결을 위한 환경 변수가 필요합니다.</p>
        <p className="mb-2 text-[#444] text-sm">프로젝트 루트에 <strong>.env</strong> 파일을 만들고 아래 내용을 채워주세요:</p>
        <pre className="bg-[rgba(86,111,75,0.08)] border border-[rgba(86,111,75,0.25)] rounded-lg p-4 text-xs text-left max-w-lg w-full break-all whitespace-pre-wrap text-[#444] my-2">
          {`VITE_SERVICE_ACCOUNT_CREDENTIALS='{"type":"service_account","project_id":"...","private_key":"...","client_email":"..."}'
VITE_SPREADSHEET_ID=your-spreadsheet-id
VITE_SHEET_NAME=Sheet1`}
        </pre>
        {serviceError && (
          <p className="text-[#b02a3c] text-xs mt-4">오류: {serviceError}</p>
        )}
      </div>
    )
  }

  return <MainApp />
}

// ===== 데이터 연동 앱 =====

function MainApp() {
  const [page, setPage] = useState('search')
  const [inputValue, setInputValue] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)

  const { data, loading } = useGoogleSheets(sheetsService, {
    autoFetch: true,
    refetchInterval: 60000
  })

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

  const suggestions = useMemo(() => {
    if (!inputValue.trim() || !showSuggestions) return []
    return childList.filter(d => d.name.includes(inputValue.trim())).slice(0, 5)
  }, [childList, inputValue, showSuggestions])

  const handleSearch = () => {
    const name = inputValue.trim()
    if (!name) { setError('아이 이름을 입력해주세요'); return }
    const found = childList.find(d => d.name === name)
    if (!found) { setError(`"${name}"을(를) 찾을 수 없어요`); return }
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
      onSelectSuggestion={(name) => { setInputValue(name); setShowSuggestions(false) }}
    />
  )
}

// ===== 검색 페이지 =====

function SearchPage({
  inputValue, setInputValue,
  suggestions, showSuggestions, setShowSuggestions,
  error, setError, loading,
  onSearch, onSelectSuggestion
}) {
  return (
    <div className="min-h-screen flex justify-center items-start bg-[#cad6c3] overflow-y-auto">
      {/* 카드 */}
      <div className="relative w-[min(100vw,480px)] min-h-screen flex flex-col items-center box-border px-[13%] pt-[12%] pb-[16%]">

        {/* 프레임 */}
        <img src={wframe} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none z-[1]" />

        {/* YKK 브랜딩 */}
        <p className="relative z-[2] flex items-center gap-2 whitespace-nowrap text-[rgb(86,111,75)] [text-shadow:0_2px_4px_rgba(0,0,0,0.12)] mb-[6%] m-0">
          <span className="text-[clamp(13px,4vw,18px)]">👑</span>
          <span className="font-[YKKFont] text-[clamp(18px,5vw,22px)] tracking-[0.14em]">YES, KIDS KINGDOM</span>
          <span className="text-[clamp(13px,4vw,18px)]">✨</span>
        </p>

        {/* 제목 */}
        <h1 className="relative z-[2] text-center text-[#566F4B] font-extrabold leading-[1.3] w-full mb-[8%] m-0 text-[clamp(40px,13vw,60px)]">
          우리 아이의<br />
          <span className="text-[#E79A6D]">기도짝</span><br />
          전화번호는?
        </h1>

        {/* 로딩 */}
        {loading && (
          <p className="relative z-[2] font-bold text-[rgba(86,111,75,0.7)] mb-[4%] whitespace-nowrap text-[clamp(12px,3vw,14px)]">
            데이터 불러오는 중…
          </p>
        )}

        {/* 입력 폼 */}
        <div className="relative z-[2] w-full mb-[6%]">
          <div className="flex justify-center items-stretch gap-[4%]">
            {/* 라벨 */}
            <span className="flex-none w-[34%] py-[0.5em] px-[0.4em] bg-[rgba(245,247,242,0.78)] rounded-lg flex items-center justify-center font-extrabold text-[#566f4b] whitespace-nowrap text-[clamp(18px,5.5vw,28px)]">
              아이 이름
            </span>

            {/* 인풋 래퍼 */}
            <div className="relative flex-1">
              <input
                type="text"
                value={inputValue}
                onChange={e => { setInputValue(e.target.value); setShowSuggestions(true); setError('') }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                onKeyDown={e => e.key === 'Enter' && onSearch()}
                placeholder="이름 입력"
                autoComplete="off"
                className={[
                  'w-full h-full min-h-[2.5em]',
                  'bg-[rgba(255,255,255,0.68)] rounded-lg',
                  'border-2 font-[Yanolja] font-bold text-center text-[#566f4b] outline-none p-0',
                  'transition-colors text-[clamp(16px,5vw,24px)]',
                  'focus:border-[#566f4b] focus:bg-[rgba(255,255,255,0.85)]',
                  'placeholder:text-[rgba(86,111,75,0.55)] placeholder:font-normal',
                  error ? 'border-[#b02a3c] input-error' : 'border-[#9caf88]'
                ].join(' ')}
              />

              {/* 자동완성 */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-[calc(100%+4px)] left-0 w-full max-h-[200px] overflow-y-auto bg-[rgba(255,255,255,0.97)] border border-[#9caf88] rounded-lg z-[30] shadow-md">
                  {suggestions.map((s, i) => (
                    <div
                      key={i}
                      className="py-[0.7em] px-[0.8em] cursor-pointer text-center text-[#566f4b] font-bold hover:bg-[#eef3e9] transition-colors text-[clamp(14px,4vw,18px)]"
                      onMouseDown={() => onSelectSuggestion(s.name)}
                    >
                      {s.name}
                    </div>
                  ))}
                </div>
              )}

              {/* 에러 */}
              {error && (
                <p className="absolute top-[calc(100%+5px)] left-1/2 -translate-x-1/2 w-max max-w-[240%] font-bold text-[#b02a3c] text-center leading-[1.3] m-0 whitespace-nowrap text-[clamp(12px,3vw,15px)]">
                  {error}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* GO 버튼 */}
        <button
          onClick={onSearch}
          disabled={loading}
          className="relative z-[2] cursor-pointer bg-[#566F4B] text-white border-none rounded-full font-[Yanolja] font-extrabold px-[2em] py-[0.5em] tracking-widest shadow-lg transition-opacity whitespace-nowrap mb-[6%] text-[clamp(20px,6vw,32px)] hover:opacity-90 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? '로딩 중…' : 'GO →'}
        </button>

        {/* 성경구절 */}
        <p className="relative z-[2] mt-auto w-full text-center text-[rgba(50,50,50,0.88)] leading-relaxed py-[0.8em] px-[1em] rounded-xl backdrop-blur-sm break-keep overflow-wrap-break-word m-0 text-[clamp(13px,3.8vw,18px)]">
          너희도 우리를 위하여 간구함으로 도우라<br />
          이는 우리가 많은 사람의 기도로 얻은 은사로 말미암아<br />
          많은 사람이 우리를 위하여 감사하게 하려 함이라<br />
          <span className="block mt-[0.5em] font-extrabold text-[#566f4b] text-[clamp(12px,3.5vw,16px)]">
            고린도후서 1장 11절
          </span>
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
    <div className="min-h-screen flex justify-center items-start bg-[#cad6c3] overflow-y-auto">
      {/* 카드 */}
      <div className="relative w-[min(100vw,480px)] min-h-screen flex flex-col items-center box-border px-[13%] pt-[12%] pb-[10%] bg-[#cad6c3]">

        {/* 프레임 */}
        <img src={wframe} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none z-[1]" />

        {/* 왕관 */}
        <img
          src={crown}
          alt="왕관"
          className="relative z-[2] pointer-events-none mb-[6%] w-[clamp(60px,20vw,120px)]"
        />

        {/* 결과 콘텐츠 */}
        <div className="relative z-[2] w-full text-center flex-1 flex flex-col justify-center">

          {/* 아이 이름 */}
          <div className="mb-[1.2em]">
            <p className="text-[rgba(86,111,75,0.65)] font-bold tracking-[0.08em] m-0 mb-[0.4em] text-[clamp(14px,3.5vw,20px)]">
              아이 이름
            </p>
            <div className="font-[Katuri] text-[#566F4B] leading-[1.1] [text-shadow:0_2px_10px_rgba(86,111,75,0.18)] text-[clamp(48px,14vw,76px)]">
              {result.name}
            </div>
          </div>

          {/* 구분선 */}
          <div className="w-[55%] h-[2px] bg-gradient-to-r from-transparent via-[rgba(156,175,136,0.8)] to-transparent mx-auto mb-[1.2em]" />

          {/* 기도짝 */}
          <div>
            <p className="text-[rgba(86,111,75,0.65)] font-bold tracking-[0.08em] m-0 mb-[0.4em] text-[clamp(14px,3.5vw,20px)]">
              기도짝 연락처
            </p>
            {result.partnerName && (
              <div className="font-[Katuri] text-[#566F4B] mb-[0.6em] text-[clamp(36px,10vw,56px)]">
                {result.partnerName}
              </div>
            )}
            <div className="relative">
              <button
                onClick={handleCopyPhone}
                className="block w-full font-[Katuri] text-[#566F4B] font-extrabold bg-[rgba(86,111,75,0.1)] border-2 border-[rgba(86,111,75,0.28)] rounded-xl px-[0.6em] py-[0.4em] tracking-[0.05em] cursor-pointer transition-all shadow-sm hover:bg-[rgba(86,111,75,0.18)] hover:scale-[1.02] text-[clamp(28px,9vw,52px)]"
              >
                {result.phone}
              </button>
              {toast && (
                <div className="toast absolute bottom-[calc(100%+8px)] left-1/2 -translate-x-1/2 bg-[rgba(50,50,50,0.88)] text-white font-bold px-[1.2em] py-[0.4em] rounded-full whitespace-nowrap pointer-events-none text-[clamp(13px,3.5vw,16px)]">
                  복사되었습니다!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 다시 조회하기 */}
        <div className="relative z-[2] mt-[6%]">
          <button
            onClick={onBack}
            className="font-[Yanolja] font-bold border-2 border-[#9caf88] rounded-full px-[1.5em] py-[0.5em] bg-[rgba(255,255,255,0.72)] text-[#566f4b] cursor-pointer whitespace-nowrap transition-colors hover:bg-[rgba(255,255,255,0.9)] text-[clamp(18px,5vw,26px)]"
          >
            ← 다시 조회하기
          </button>
        </div>

        {/* YKK 브랜딩 */}
        <p className="relative z-[2] mt-[4%] w-full font-[YKKFont] text-[#566F4B] tracking-[0.14em] whitespace-nowrap text-center opacity-70 m-0 text-[clamp(16px,4.5vw,22px)]">
          👑 YES, KIDS KINGDOM ✨
        </p>

      </div>
    </div>
  )
}

export default App
