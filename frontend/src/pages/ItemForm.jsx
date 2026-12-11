
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CATEGORIES,
  createItem,
  getItem,
  readImage,
  updateItem
} from '../api'

const EMPTY_FORM = {
  type: 'LOST',
  title: '',
  category: CATEGORIES[0],
  location: '',
  description: '',
  contact: '',
  image: null
}

export default function ItemForm({ user }) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(Boolean(id))

  // 수정 화면일 경우 기존 신고 데이터 조회
  useEffect(() => {
    let active = true

    setError('')
    setForm(EMPTY_FORM)
    setLoading(Boolean(id))

    if (id) {
      getItem(id)
          .then(data => {
            if (active) setForm(data)
          })
          .catch(e => {
            if (active) setError(e.message)
          })
          .finally(() => {
            if (active) setLoading(false)
          })
    }

    return () => {
      active = false
    }
  }, [id])

  // 입력값 변경
  function handleChange(e) {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  // 사진 선택 및 미리보기
  async function handleImage(e) {
    const file = e.target.files[0]

    if (!file) return

    try {
      const image = await readImage(file)

      setForm(prev => ({
        ...prev,
        image
      }))

      setError('')
    } catch (err) {
      setError(err.message)
    }

    e.target.value = ''
  }

  // 신고 등록 및 수정
  async function handleSubmit(e) {
    e.preventDefault()

    if (submitting) return

    // 필수 입력값 검증
    if (
        !form.title.trim() ||
        !form.location.trim() ||
        !form.description.trim() ||
        !form.contact.trim()
    ) {
      setError('제목, 장소, 내용, 연락 방법을 입력해주세요.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const saved = id
          ? await updateItem(id, form)
          : await createItem(form)

      navigate(`/items/${saved.id}`)

    } catch (err) {
      // 신고 저장 성공 후 사진 업로드만 실패한 경우
      if (err.savedId) {
        alert(err.message)
        navigate(`/items/${err.savedId}`)
        return
      }

      setError(err.message)

    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <p className="panel empty" role="status">불러오는 중...</p>

  if (id && !form.id) {
    return (
        <p className="error">
          {error || '신고를 불러오지 못했습니다.'}
        </p>
    )
  }

  // 남의 글은 수정 화면을 보여주지 않음
  if (id && form.writer !== user) {
    return <p className="error">본인이 작성한 글만 수정할 수 있습니다.</p>
  }

  return (
      <form className="panel item-form" onSubmit={handleSubmit}>

        <h1>{id ? '신고 수정' : '신고 등록'}</h1>

        <fieldset className="field">
          <legend>유형</legend>

          <div className="segmented">

            <label className={form.type === 'LOST' ? 'on' : ''}>
              <input
                  type="radio"
                  name="type"
                  value="LOST"
                  checked={form.type === 'LOST'}
                  onChange={handleChange}
              />
              물건을 잃어버렸어요
            </label>

            <label className={form.type === 'FOUND' ? 'on' : ''}>
              <input
                  type="radio"
                  name="type"
                  value="FOUND"
                  checked={form.type === 'FOUND'}
                  onChange={handleChange}
              />
              물건을 주웠어요
            </label>

          </div>
        </fieldset>

        <label className="field">
          <span>제목 <em>*</em></span>

          <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="예: 검은색 가죽 지갑"
              maxLength={100}
              required
          />
        </label>

        <label className="field">
          <span>카테고리</span>

          <select
              name="category"
              value={form.category}
              onChange={handleChange}
          >
            {CATEGORIES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>장소 <em>*</em></span>

          <input
              name="location"
              value={form.location}
              onChange={handleChange}
              placeholder="예: 뉴턴홀 313호"
              maxLength={100}
              required
          />
        </label>

        <label className="field">
          <span>연락 방법 <em>*</em></span>

          <input
              name="contact"
              value={form.contact}
              onChange={handleChange}
              placeholder="예: 이메일, 오픈채팅"
              maxLength={100}
              required
          />
        </label>

        <label className="field">
          <span>내용 <em>*</em></span>

          <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={4}
              placeholder="색상, 특징 등을 적어 주세요."
              maxLength={2000}
              required
          />
        </label>

        <div className="field">
          <span>사진 <small>(10MB 이하)</small></span>

          {form.image ? (
              <div className="preview">

                <img
                    src={form.image.url}
                    alt="첨부한 사진 미리보기"
                />

                {!form.image.id && (
                    <button
                        type="button"
                        className="secondary"
                        onClick={() => setForm(prev => ({
                          ...prev,
                          image: null
                        }))}
                    >
                      사진 빼기
                    </button>
                )}

              </div>
          ) : (
              <label className="upload">

                <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif"
                    onChange={handleImage}
                />

                클릭해서 사진 고르기

              </label>
          )}
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <div className="actions end">

          <button
              type="button"
              className="secondary"
              onClick={() => navigate(-1)}
          >
            취소
          </button>

          <button
              type="submit"
              disabled={submitting}
          >
            {submitting
                ? '저장 중...'
                : id ? '수정하기' : '등록하기'}
          </button>

        </div>

      </form>
  )
}
