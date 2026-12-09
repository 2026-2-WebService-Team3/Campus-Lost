import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CATEGORIES,
  STATUS_LABEL,
  getItems,
  getMapItems
} from '../api'
import ItemCard from '../components/ItemCard'
import CampusMap from '../components/CampusMap'

// 기본 검색 조건
const EMPTY_SEARCH = {
  type: '',
  category: '',
  location: '',
  from: '',
  to: '',
  keyword: '',
  status: ''
}

export default function ItemList() {

  // 검색 조건 및 페이지 상태
  const [form, setForm] = useState(EMPTY_SEARCH)
  const [search, setSearch] = useState(EMPTY_SEARCH)
  const [page, setPage] = useState(0)
  const [sort, setSort] = useState('newest')
  const [view, setView] = useState('list')
  // API 응답 데이터
  const [result, setResult] = useState({
    content: [],
    totalPages: 1,
    totalElements: 0
  })

  // 로딩 및 오류 상태
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchError, setSearchError] = useState('')

// 검색 조건과 화면 방식에 따른 API 호출
  useEffect(() => {

    let active = true

    const controller = new AbortController()

    setLoading(true)
    setError('')

    const promise = view === 'map'
        ? getMapItems(
            { ...search, sort },
            controller.signal
        )
        : getItems({
          ...search,
          page,
          sort,
          signal: controller.signal
        })

    promise

        .then(data => {
          if (active) {
            setResult(data)
          }
        })

        .catch(err => {
          if (active) {
            setError(err.message)
          }
        })

        .finally(() => {
          if (active) {
            setLoading(false)
          }
        })

    return () => {
      active = false
      controller.abort()
    }

  }, [search, page, sort, view])

  // 검색 입력값 변경
  function handleChange(e) {

    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))

    setSearchError('')
  }

  // 검색 실행
  function handleSearch(e) {

    e.preventDefault()

    // 날짜 범위 검증
    if (form.from && form.to && form.from > form.to) {

      setSearchError(
          '시작 날짜는 종료 날짜보다 늦을 수 없습니다.'
      )

      return
    }

    setSearchError('')

    // 모든 검색 조건을 Backend로 전달
    setSearch({
      ...form,
      location: form.location.trim(),
      keyword: form.keyword.trim()
    })

    // 새로운 검색은 첫 페이지부터 조회
    setPage(0)
  }

  // 검색 조건 초기화
  function handleReset() {

    setForm({ ...EMPTY_SEARCH })

    setSearch({ ...EMPTY_SEARCH })

    setPage(0)

    setSearchError('')
  }

  function handleViewChange(nextView) {

    setView(nextView)

    setPage(0)
  }

  return (
      <>

        <section className="page-head">

          <h1>분실물·습득물 찾기</h1>

          <p className="sub">
            잃어버린 물건과 주운 물건을 한곳에서 찾아보세요.
          </p>

        </section>

        {/* 복합검색 화면 */}
        <form
            className="search" role="search"
            onSubmit={handleSearch}
        >

          {/* 키워드 검색 */}
          <label className="field keyword">

            <span className="sr">키워드</span>

            <input
                name="keyword"
                value={form.keyword}
                onChange={handleChange}
                type="search"
                placeholder="제목·내용으로 검색"
            />

          </label>

          {/* 장소 검색 */}
          <label className="field">

            <span className="sr">장소</span>

            <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="장소 (예: 뉴턴홀)"
            />

          </label>

          {/* 신고 유형 검색 */}
          <label className="field">

            <span className="sr">유형</span>

            <select
                name="type"
                value={form.type}
                onChange={handleChange}
            >

              <option value="">유형 전체</option>

              <option value="LOST">분실</option>

              <option value="FOUND">습득</option>

            </select>

          </label>

          {/* 카테고리 검색 */}
          <label className="field">

            <span className="sr">카테고리</span>

            <select
                name="category"
                value={form.category}
                onChange={handleChange}
            >

              <option value="">카테고리 전체</option>

              {CATEGORIES.map(c => (

                  <option key={c} value={c}>
                    {c}
                  </option>

              ))}

            </select>

          </label>

          {/* 신규: 반환 상태 검색 */}
          <label className="field">

            <span className="sr">반환 상태</span>

            <select
                name="status"
                value={form.status}
                onChange={handleChange}
            >

              <option value="">반환 상태 전체</option>

              {Object.entries(STATUS_LABEL).map(
                  ([value, label]) => (

                      <option key={value} value={value}>
                        {label}
                      </option>

                  )
              )}

            </select>

          </label>

          {/* 등록 날짜 범위 검색 */}
          <fieldset className="field dates">

            <legend>등록 날짜</legend>

            <div className="range">

              <input
                  type="date"
                  name="from"
                  value={form.from}
                  onChange={handleChange}
                  aria-label="시작 날짜"
              />

              <span>~</span>

              <input
                  type="date"
                  name="to"
                  value={form.to}
                  onChange={handleChange}
                  aria-label="끝 날짜"
              />

            </div>

          </fieldset>

          {/* 검색 및 초기화 버튼 */}
          <div className="search-actions">

            <button
                type="button"
                className="secondary"
                onClick={handleReset}
            >
              초기화
            </button>

            <button type="submit">
              검색
            </button>

          </div>

          {/* 검색 조건 오류 */}
          {searchError && (
              <p className="error" role="alert">
                {searchError}
              </p>
          )}

        </form>

        {/* 검색 결과 개수 및 정렬 */}
        <div className="list-bar">

      <span role="status">

    {loading || error
        ? '총 -건'
        : (
            <>
              총 <strong>{result.totalElements}</strong>건
            </>
        )
    }

  </span>

          <div className="list-controls">

            {/* 목록 및 지도 전환 버튼 */}
            <div
                className="view-switch"
                aria-label="검색 결과 표시 방식"
            >

              <button
                  type="button"
                  className={view === 'list' ? '' : 'secondary'}
                  aria-pressed={view === 'list'}
                  onClick={() => handleViewChange('list')}
              >
                목록 보기
              </button>

              <button
                  type="button"
                  className={view === 'map' ? '' : 'secondary'}
                  aria-pressed={view === 'map'}
                  onClick={() => handleViewChange('map')}
              >
                지도 보기
              </button>

            </div>

            {/* 기존 정렬 기능 */}
            <select
                value={sort}
                onChange={e => {

                  setSort(e.target.value)

                  setPage(0)

                }}
                aria-label="정렬"
            >

              <option value="newest">최신순</option>

              <option value="oldest">오래된순</option>

            </select>

          </div>

        </div>
        {/* API 오류 처리 */}
        {error ? (

            <div className="panel empty" role="alert">

              <p className="error">
                {error}
              </p>

              <button
                  className="secondary"
                  onClick={() =>
                      setSearch(prev => ({ ...prev }))
                  }
              >
                다시 시도
              </button>

            </div>

        ) : loading ? (

            /* 로딩 화면 */
            <div className="panel empty">

              <p>신고 목록을 불러오는 중...</p>

            </div>

        ) : view === 'map' ? (

    <CampusMap items={result.content} />

      ) : result.content.length === 0 ? (

            /* 검색 결과가 없는 경우 */
            <div className="panel empty">

              <p>조건에 맞는 신고가 없습니다.</p>

              <Link
                  to="/items/new"
                  className="button"
              >
                신고 등록하기
              </Link>

            </div>

        ) : (

            /* Backend에서 반환한 신고 목록 */
            <ul className="cards panel">

              {result.content.map(item => (
                  <ItemCard key={item.id} item={item} />
              ))}

            </ul>

        )}

        {/* Backend 페이지네이션 */}
        {view === 'list' &&
           !loading &&
               !error &&
           result.totalPages > 1 && (

            <nav
                className="pagination"
                aria-label="페이지"
            >

              {/* 이전 페이지 */}
              <button
                  className="secondary"
                  disabled={page === 0}
                  onClick={() =>
                      setPage(prev => prev - 1)
                  }
              >
                이전
              </button>

              {/* 페이지 번호 */}
              {Array.from(

                  { length: result.totalPages },

                  (_, i) => (

                      <button
                          key={i}
                          className={
                            i === page ? '' : 'secondary'
                          }
                          aria-current={
                            i === page ? 'page' : undefined
                          }
                          onClick={() => setPage(i)}
                      >
                        {i + 1}
                      </button>

                  )

              )}

              {/* 다음 페이지 */}
              <button
                  className="secondary"
                  disabled={page >= result.totalPages - 1}
                  onClick={() =>
                      setPage(prev => prev + 1)
                  }
              >
                다음
              </button>

            </nav>

        )}

      </>
  )
}
