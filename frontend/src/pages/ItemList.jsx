
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CATEGORIES,
  TYPE_LABEL,
  STATUS_LABEL,
  getItems
} from '../api'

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

  // Backend 복합검색 및 페이지네이션 API 호출
  useEffect(() => {

    let active = true

    setLoading(true)
    setError('')

    getItems({
      ...search,
      page,
      sort
    })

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
    }

  }, [search, page, sort])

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
            className="panel search"
            onSubmit={handleSearch}
        >

          {/* 신고 유형 검색 */}
          <label className="field">

            <span>유형</span>

            <select
                name="type"
                value={form.type}
                onChange={handleChange}
            >

              <option value="">전체</option>

              <option value="LOST">분실</option>

              <option value="FOUND">습득</option>

            </select>

          </label>

          {/* 카테고리 검색 */}
          <label className="field">

            <span>카테고리</span>

            <select
                name="category"
                value={form.category}
                onChange={handleChange}
            >

              <option value="">전체</option>

              {CATEGORIES.map(c => (

                  <option key={c} value={c}>
                    {c}
                  </option>

              ))}

            </select>

          </label>

          {/* 신규: 반환 상태 검색 */}
          <label className="field">

            <span>반환 상태</span>

            <select
                name="status"
                value={form.status}
                onChange={handleChange}
            >

              <option value="">전체</option>

              {Object.entries(STATUS_LABEL).map(
                  ([value, label]) => (

                      <option key={value} value={value}>
                        {label}
                      </option>

                  )
              )}

            </select>

          </label>

          {/* 장소 검색 */}
          <label className="field">

            <span>장소</span>

            <input
                name="location"
                value={form.location}
                onChange={handleChange}
                placeholder="예: 뉴턴홀"
            />

          </label>

          {/* 키워드 검색 */}
          <label className="field">

            <span>키워드</span>

            <input
                name="keyword"
                value={form.keyword}
                onChange={handleChange}
                placeholder="제목·내용"
            />

          </label>

          {/* 등록 날짜 범위 검색 */}
          <fieldset className="field wide">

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

        </form>

        {/* 검색 조건 오류 */}
        {searchError && (

            <p className="error">
              {searchError}
            </p>

        )}

        {/* 검색 결과 개수 및 정렬 */}
        <div className="list-bar">

        <span>

          {loading || error

              ? '총 -건'

              : (
                  <>
                    총 <strong>{result.totalElements}</strong>건
                  </>
              )

          }

        </span>

          <select
              value={sort}
              onChange={e => {

                setSort(e.target.value)

                // 정렬 변경 시 첫 페이지 조회
                setPage(0)

              }}
              aria-label="정렬"
          >

            <option value="newest">최신순</option>

            <option value="oldest">오래된순</option>

          </select>

        </div>

        {/* API 오류 처리 */}
        {error ? (

            <div className="panel empty">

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
            <ul className="cards">

              {result.content.map(item => (

                  <li key={item.id}>

                    <Link
                        to={`/items/${item.id}`}
                        className="card"
                    >

                      <div className="thumb">

                        {/* 첨부 사진 출력 */}
                        {item.image ? (

                            <img
                                src={item.image.url}
                                alt={item.title}
                            />

                        ) : (

                            <span>사진 없음</span>

                        )}

                        {/* 분실·습득 유형 표시 */}
                        <span
                            className={`badge ${item.type.toLowerCase()}`}
                        >
                    {TYPE_LABEL[item.type]}
                  </span>

                      </div>

                      <div className="card-body">

                        {/* 카테고리 */}
                        <span className="category">
                    {item.category}
                  </span>

                        {/* 제목 */}
                        <h3>{item.title}</h3>

                        {/* 장소 */}
                        <p className="meta">
                          {item.location}
                        </p>

                        {/* 등록 날짜 */}
                        <p className="meta">
                          {item.date}
                        </p>

                      </div>

                    </Link>

                  </li>

              ))}

            </ul>

        )}

        {/* Backend 페이지네이션 */}
        {!loading && !error && result.totalPages > 1 && (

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
