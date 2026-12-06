
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  STATUS_LABEL,
  TYPE_LABEL,
  deleteItem,
  getItem,
  returnItem
} from '../api'
import Photo from '../components/Photo'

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
  if (error) {
    return (
        <div className="panel empty" role="alert">
          <p className="error">{error}</p>
          <Link to="/" className="button secondary">목록으로</Link>
        </div>
    )
  }
  if (!item) return <p className="panel empty" role="status">불러오는 중...</p>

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
            <Photo image={item.image} alt={item.title} />
          </div>

          <div className="detail-info">

            {/* 작성자와 장소 */}
            <div className="writer">
              <span className="avatar" aria-hidden="true">
                {item.writer ? item.writer[0].toUpperCase() : '?'}
              </span>
              <div>
                <strong>{item.writer || '알 수 없음'}</strong>
                <p className="meta">{item.location}</p>
              </div>
            </div>

            {/* 신고 유형과 반환 상태 */}
            <div>
              <span className={`badge ${item.type.toLowerCase()}`}>
                {TYPE_LABEL[item.type]}
              </span>
              <span className="badge status">{STATUS_LABEL[item.status]}</span>
            </div>

            <div>
              <h1>{item.title}</h1>
              <p className="meta">{item.category} · {item.date} 등록</p>
            </div>

            {/* 상세 설명 */}
            <p className={item.description
                ? 'description'
                : 'description muted'}>
              {item.description || '내용이 없습니다.'}
            </p>

            {/* 연락 방법 */}
            <dl>
              <dt>연락 방법</dt>
              <dd>{item.contact}</dd>
            </dl>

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

                  {item.status === 'UNRETURNED' && (
                      <button
                          onClick={handleReturn}
                          disabled={returning}
                      >
                        {returning ? '처리 중...' : '반환 처리'}
                      </button>
                  )}

                  {/* 삭제 버튼 */}
                  <button
                      className="danger"
                      onClick={handleDelete}
                      disabled={deleting}
                  >
                    {deleting ? '삭제 중...' : '삭제'}
                  </button>
                  </>
              )}

            </div>
          </div>
        </article>
      </>
  )
}
