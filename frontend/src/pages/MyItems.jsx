import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  STATUS_LABEL,
  TYPE_LABEL,
  deleteItem,
  getMyItems,
  returnItem
} from '../api'

export default function MyItems() {
  const [page, setPage] = useState(0)
  const [reload, setReload] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true

    getMyItems(page)
        .then(data => {
          if (!active) return

          // 마지막 페이지의 글을 모두 삭제하면 이전 페이지로 이동
          if (data.content.length === 0 && page > 0) {
            setPage(page - 1)
            return
          }

          setResult(data)
          setError('')
        })
        .catch(e => {
          if (active) setError(e.message)
        })

    return () => {
      active = false
    }
  }, [page, reload])

  // 삭제·반환 처리 후 목록 다시 조회
  async function handleAction(message, action, id) {
    if (busy || !confirm(message)) return

    setBusy(true)

    try {
      await action(id)
      setReload(prev => prev + 1)

    } catch (e) {
      alert(e.message)

    } finally {
      setBusy(false)
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!result) return <p>불러오는 중...</p>

  return (
      <>
        <section className="page-head">
          <h1>내 글 관리</h1>
          <p className="sub">총 {result.totalElements}건</p>
        </section>

        {result.content.length === 0 ? (

            <div className="panel empty">
              <p>작성한 글이 없습니다.</p>
              <Link to="/items/new" className="button">신고 등록하기</Link>
            </div>

        ) : (

            <ul className="my-list">
              {result.content.map(item => (
                  <li key={item.id} className="panel my-item">

                    <div>
                      <span className={`badge ${item.type.toLowerCase()}`}>
                        {TYPE_LABEL[item.type]}
                      </span>
                      <Link to={`/items/${item.id}`}>{item.title}</Link>
                      <p className="meta">
                        {item.location} · {item.date} · {STATUS_LABEL[item.status]}
                      </p>
                    </div>

                    <div className="my-actions">
                      <Link
                          to={`/items/${item.id}/edit`}
                          className="button secondary"
                      >
                        수정
                      </Link>

                      <button
                          className="danger"
                          disabled={busy}
                          onClick={() => handleAction(
                              '이 신고를 삭제할까요? 되돌릴 수 없습니다.',
                              deleteItem,
                              item.id
                          )}
                      >
                        삭제
                      </button>

                      {item.status === 'UNRETURNED' && (
                          <button
                              disabled={busy}
                              onClick={() => handleAction(
                                  '반환 완료로 처리할까요? 되돌릴 수 없습니다.',
                                  returnItem,
                                  item.id
                              )}
                          >
                            반환 처리
                          </button>
                      )}
                    </div>
                  </li>
              ))}
            </ul>

        )}

        {result.totalPages > 1 && (
            <nav className="pagination">
              <button
                  className="secondary"
                  disabled={result.first}
                  onClick={() => setPage(page - 1)}
              >
                이전
              </button>
              <span>{page + 1} / {result.totalPages}</span>
              <button
                  className="secondary"
                  disabled={result.last}
                  onClick={() => setPage(page + 1)}
              >
                다음
              </button>
            </nav>
        )}
      </>
  )
}
