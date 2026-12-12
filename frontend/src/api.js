const ITEMS_URL = '/api/items'

// 카테고리 변환
const CATEGORY_MAP = {
  '전자기기': 'ELECTRONICS',
  '지갑/카드': 'WALLET_CARD',
  '가방': 'BAG',
  '의류': 'CLOTHING',
  '도서/문구': 'BOOK_STATIONERY',
  '기타': 'ETC',
}

const REVERSE_CATEGORY_MAP = Object.fromEntries(
    Object.entries(CATEGORY_MAP).map(
        ([key, value]) => [value, key]
    )
)

export const CATEGORIES = Object.keys(CATEGORY_MAP)

export const TYPE_LABEL = {
  LOST: '분실',
  FOUND: '습득',
}

export const STATUS_LABEL = {
  UNRETURNED: '미반환',
  RETURNED: '반환 완료',
}

// XSRF-TOKEN 쿠키 읽기
function readCsrfCookie() {
  const match = document.cookie.match(/(?:^|; )XSRF-TOKEN=([^;]*)/)
  return match ? decodeURIComponent(match[1]) : ''
}

// 쿠키가 없으면(첫 방문, 로그인·로그아웃 직후) 새로 발급
async function getCsrfToken() {
  if (!readCsrfCookie()) {
    await fetch('/api/auth/csrf')
  }
  return readCsrfCookie()
}

// 공통 HTTP 요청 처리
async function request(path, options = {}) {

  // 상대 경로 요청: 개발은 Vite proxy, 배포는 Vercel rewrite가 Backend로 전달
  const method = options.method || 'GET'
  const headers = { ...options.headers }

  // GET 외 요청에는 CSRF 토큰 헤더 추가
  if (method !== 'GET') {
    headers['X-XSRF-TOKEN'] = await getCsrfToken()
  }

  const response = await fetch(path, { ...options, headers })

  if (!response.ok) {

    const error = await response.json().catch(() => ({}))

    // 세션이 만료되면 App에 알림 (로그인 실패의 401은 제외)
    if (response.status === 401 && !path.startsWith('/api/auth/')) {
      window.dispatchEvent(new Event('auth:expired'))
    }

    const apiError = new Error(
        error.message ||
        `API 요청 실패 (${response.status})`
    )

    apiError.status = response.status

    throw apiError
  }

  if (response.status === 204) return null

  return response.json()
}

// Backend → Frontend 데이터 변환
function normalizeItem(item) {

  const attachment = item.attachments?.[0]

  return {
    ...item,

    category:
        REVERSE_CATEGORY_MAP[item.category] || item.category,

    date: item.createdAt?.slice(0, 10) || '',

    image: attachment
        ? {
          id: attachment.id,

          name: attachment.originalFilename,

          url:
              `/api/attachments/${attachment.id}/view`,

          downloadUrl:
              `/api/attachments/${attachment.id}/download`,
        }
        : null,
  }
}

// Frontend → Backend Request DTO
function toRequest(data) {

  return {
    title: data.title,
    description: data.description,
    type: data.type,

    category:
        CATEGORY_MAP[data.category] || data.category,

    location: data.location,
    contact: data.contact,
  }
}

// GET: Backend 복합검색 + 페이지네이션 + 정렬
export async function getItems({
                                 type,
                                 category,
                                 location,
                                 from,
                                 to,
                                 keyword,
                                 status,
                                 page = 0,
                                 size = 6,
                                 sort = 'newest',
                                 signal,
                               } = {}) {

  const params = new URLSearchParams()

  // 유형
  if (type) {
    params.set('type', type)
  }

  // 카테고리
  if (category) {

    params.set(
        'category',
        CATEGORY_MAP[category] || category
    )
  }

  // 장소
  if (location?.trim()) {
    params.set('location', location.trim())
  }

  // 키워드
  if (keyword?.trim()) {
    params.set('keyword', keyword.trim())
  }

  // 반환 상태
  if (status) {
    params.set('status', status)
  }

  // 시작 날짜
  if (from) {
    params.set('from', from)
  }

  // 종료 날짜
  if (to) {
    params.set('to', to)
  }

  // 페이지네이션
  params.set('page', String(page))
  params.set('size', String(size))

  // 정렬
  params.set(
      'sort',
      sort === 'oldest'
          ? 'createdAt,asc'
          : 'createdAt,desc'
  )

  // Backend에서 검색과 페이지네이션 처리
  const data = await request(
      `${ITEMS_URL}/page?${params.toString()}`,{signal}
  )

  // 응답 데이터만 화면 형식으로 변환
  return {
    ...data,

    content: data.content.map(normalizeItem),
  }
}
// GET: 지도 표시용 전체 검색 결과 조회
export async function getMapItems(search = {}, signal) {

  const items = new Map()

  let page = 0
  let data

  do {

    data = await getItems({
      ...search,
      size: 100,
      page,
      signal
    })

    // ID를 기준으로 중복 데이터 방지
    for (const item of data.content) {
      items.set(item.id, item)
    }

    page += 1

  } while (page < data.totalPages && !signal?.aborted)

  return {
    content: [...items.values()],
    totalElements: items.size,
    totalPages: 1
  }
}
// GET: 내가 작성한 글 (페이지네이션)
export async function getMyItems(page = 0, size = 6) {

  const data = await request(
      `${ITEMS_URL}/my?page=${page}&size=${size}`
  )

  return {
    ...data,

    content: data.content.map(normalizeItem),
  }
}

// GET: 상세 조회
export async function getItem(id) {

  const data = await request(
      `${ITEMS_URL}/${id}`
  )

  return normalizeItem(data)
}

// POST: 신고 등록
export async function createItem(data) {

  const saved = await request(ITEMS_URL, {

    method: 'POST',

    headers: {
      'Content-Type': 'application/json',
    },

    body: JSON.stringify(toRequest(data)),
  })

  return saveImage(saved, data.image)
}

// PUT: 신고 수정
export async function updateItem(id, data) {

  const saved = await request(
      `${ITEMS_URL}/${id}`, {

        method: 'PUT',

        headers: {
          'Content-Type': 'application/json',
        },

        body: JSON.stringify(toRequest(data)),
      }
  )

  return saveImage(saved, data.image)
}

// DELETE: 신고 삭제
export async function deleteItem(id) {

  await request(
      `${ITEMS_URL}/${id}`, {

        method: 'DELETE',
      }
  )
}

// PATCH: 반환 처리
export async function returnItem(id) {

  const data = await request(
      `${ITEMS_URL}/${id}/return`, {

        method: 'PATCH',
      }
  )

  return normalizeItem(data)
}

// POST: 사진 업로드
export async function uploadImage(id, file) {

  const formData = new FormData()

  formData.append('files', file)

  return request(
      `${ITEMS_URL}/${id}/attachments`, {

        method: 'POST',

        body: formData,
      }
  )
}

// 신고 저장 후 사진 업로드
async function saveImage(saved, image) {

  if (!image?.file) {

    return normalizeItem(saved)
  }

  try {

    await uploadImage(saved.id, image.file)

  } catch (error) {

    const uploadError = new Error(
        `신고는 저장됐지만 사진 업로드에 실패했습니다: ${error.message}`
    )

    uploadError.savedId = saved.id

    throw uploadError
  }

  return getItem(saved.id)
}

// 사진 용량 제한
export const MAX_IMAGE_SIZE = 10 * 1024 * 1024

// 사진 미리보기
export function readImage(file) {

  return new Promise((resolve, reject) => {

    if (
        !['image/jpeg', 'image/png', 'image/gif']
            .includes(file.type)
    ) {

      return reject(
          new Error('JPG, PNG, GIF 파일만 가능합니다.')
      )
    }

    if (file.size > MAX_IMAGE_SIZE) {

      return reject(
          new Error('사진은 10MB 이하만 올릴 수 있습니다.')
      )
    }

    const reader = new FileReader()

    reader.onload = () => resolve({

      name: file.name,

      url: reader.result,

      file: file,
    })

    reader.onerror = () => reject(
        new Error('사진을 읽지 못했습니다.')
    )

    reader.readAsDataURL(file)
  })
}

// 회원가입
export function register(username, password) {
  return postAuth('/api/auth/register', { username, password })
}

// 로그인
export function login(username, password) {
  return postAuth('/api/auth/login', { username, password })
}

// 로그아웃
export function logout() {
  return request('/api/auth/logout', { method: 'POST' })
}

// 사용할 수 있는 로그인 방식 (Google 설정 여부)
export function getAuthProviders() {
  return request('/api/auth/providers')
}

// Google 로그인 시작 주소 (Backend가 Google 화면으로 이동시킴)
export const GOOGLE_LOGIN_URL = '/api/oauth2/authorization/google'

// 로그인한 사용자 조회 (비로그인은 401)
export function getMe() {
  return request('/api/auth/me')
}

function postAuth(path, body) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
