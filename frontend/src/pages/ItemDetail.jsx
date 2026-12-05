
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  STATUS_LABEL,
  TYPE_LABEL,
  deleteItem,
  getItem,
  returnItem
} from '../api'

export default function ItemDetail({ user }) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [item, setItem] = useState(null)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [returning, setReturning] = useState(false)

  // Backend에서 상세 데이터 조회
  useEffect(() => {
    let active = true

    setItem(null)
    setError('')

    getItem(id)
        .then(data => {
          if (active) setItem(data)
        })
        .catch(e => {
          if (active) setError(e.message)
        })

    return () => {
      active = false
    }
  }, [id])

  // 신고 삭제
  async function handleDelete() {
    if (deleting) return

    if (!confirm('이 신고를 삭제할까요? 되돌릴 수 없습니다.')) {
      return
    }

    setDeleting(true)

    try {
      await deleteItem(id)
      navigate('/')

    } catch (e) {
      alert(e.message)

    } finally {
      setDeleting(false)
    }
  }

  // 반환 처리
  async function handleReturn() {
    if (returning) return

    if (!confirm('반환 완료로 처리할까요? 되돌릴 수 없습니다.')) {
      return
    }

    setReturning(true)

    try {
      setItem(await returnItem(id))

    } catch (e) {
      alert(e.message)

    } finally {
      setReturning(false)
    }
  }

  // 오류 및 로딩 처리
  if (error) return <p className="error">{error}</p>
  if (!item) return <p>불러오는 중...</p>

  // 작성자 본인에게만 관리 버튼 표시 (권한 검사는 Backend가 담당)
  const isOwner = Boolean(user) && item.writer === user

  return (
      <>
        <Link to="/" className="back">
          ← 목록으로
        </Link>

        <article className="panel detail">

          {/* 사진 미리보기 */}
          <div className="detail-photo">
            {item.image ? (
                <img src={item.image.url} alt={item.title} />
            ) : (
                <span>사진 없음</span>
            )}
          </div>

          <div className="detail-info">

            {/* 신고 유형 및 카테고리 */}
            <div>
            <span className={`badge ${item.type.toLowerCase()}`}>
              {TYPE_LABEL[item.type]}
            </span>

              <span className="category">
              {item.category}
            </span>
            </div>

            <h1>{item.title}</h1>

            {/* 상세 정보 */}
            <dl>
              <dt>상태</dt>
              <dd>{STATUS_LABEL[item.status]}</dd>

              <dt>작성자</dt>
              <dd>{item.writer || '알 수 없음'}</dd>

              <dt>장소</dt>
              <dd>{item.location}</dd>

              <dt>등록 날짜</dt>
              <dd>{item.date}</dd>

              <dt>연락 방법</dt>
              <dd>{item.contact}</dd>
            </dl>

            {/* 상세 설명 */}
            <p className={item.description
                ? 'description'
                : 'description muted'}>
              {item.description || '내용이 없습니다.'}
            </p>

            <div className="actions">

              {/* 사진 다운로드 */}
              {item.image && (
                  <a
                      href={item.image.downloadUrl}
                      download={item.image.name}
                      className="button secondary"
                  >
                    사진 다운로드
                  </a>
              )}

              {isOwner && (
                  <>
                  {/* 수정 페이지 이동 */}
                  <Link
                      to={`/items/${item.id}/edit`}
                      className="button secondary"
                  >
                    수정
                  </Link>

                  {/* 삭제 버튼 */}
                  <button
                      className="danger"
                      onClick={handleDelete}
                      disabled={deleting}
                  >
                    {deleting ? '삭제 중...' : '삭제'}
                  </button>

                  {item.status === 'UNRETURNED' && (
                      <button
                          onClick={handleReturn}
                          disabled={returning}
                      >
                        {returning ? '처리 중...' : '반환 처리'}
                      </button>
                  )}
                  </>
              )}

            </div>
          </div>
        </article>
      </>
  )
}
