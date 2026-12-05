import { Link } from 'react-router-dom'
import { STATUS_LABEL, TYPE_LABEL } from '../api'
import Photo from './Photo'

// 목록·내 글에서 함께 쓰는 사진 카드 (children: 카드 아래 버튼)
export default function ItemCard({ item, children }) {
  return (
      <li className="card">
        <Link to={`/items/${item.id}`} className="card-link">
          <div className="thumb">
            <Photo image={item.image} />
            {item.status === 'RETURNED' && (
                <span className="done">{STATUS_LABEL.RETURNED}</span>
            )}
          </div>
          <h2>{item.title}</h2>
          <p className="place">{item.location}</p>
          <p className="meta">{item.category} · {item.date}</p>
          <span className={`badge ${item.type.toLowerCase()}`}>
            {TYPE_LABEL[item.type]}
          </span>
        </Link>
        {children}
      </li>
  )
}
