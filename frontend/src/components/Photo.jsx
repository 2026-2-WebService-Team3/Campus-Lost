import { useState } from 'react'

// 사진이 없거나 불러오지 못하면 '사진 없음' 표시
export default function Photo({ image, alt = '' }) {
  const [failedUrl, setFailedUrl] = useState(null)

  if (!image || failedUrl === image.url) return <span>사진 없음</span>

  return (
      <img
          src={image.url}
          alt={alt}
          loading="lazy"
          onError={() => setFailedUrl(image.url)}
      />
  )
}
