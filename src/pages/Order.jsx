import { useEffect, useRef, useState } from 'react'
import products from '../data/products.js'
import Toast from '../components/Toast.jsx'
import '../styles/Order.css'

// 숫자를 '9,500원' 모양으로 바꾼다
function formatWon(value) {
  return `${value.toLocaleString('ko-KR')}원`
}

// 입력 칸 순서. 빈칸이 여러 개면 이 순서로 첫 번째 칸에 커서를 옮긴다
const FIELD_ORDER = ['name', 'phone', 'productId', 'quantity', 'address']

// 각 칸의 화면 id (커서를 옮길 때 쓴다)
const FIELD_IDS = {
  name: 'order-name',
  phone: 'order-phone',
  productId: 'order-product',
  quantity: 'order-quantity',
  address: 'order-address',
}

// 연락처 형식: 010-0000-0000
const PHONE_PATTERN = /^010-\d{4}-\d{4}$/

// 입력값을 확인해서 칸마다 안내 문구를 돌려준다. 문제없는 칸은 빠진다
function validate({ name, phone, productId, quantity, address }, product) {
  const errors = {}

  if (name.trim() === '') errors.name = '주문자명을 입력해 주세요'

  if (phone.trim() === '') {
    errors.phone = '연락처를 입력해 주세요'
  } else if (!PHONE_PATTERN.test(phone.trim())) {
    errors.phone = '연락처는 010-0000-0000 형식으로 입력해 주세요'
  }

  if (productId === '') errors.productId = '상품을 입력해 주세요'

  const quantityNumber = Number(quantity)
  if (quantity.trim() === '') {
    errors.quantity = '수량을 입력해 주세요'
  } else if (!Number.isInteger(quantityNumber) || quantityNumber < 1) {
    errors.quantity = '수량은 1개 이상으로 입력해 주세요'
  } else if (product && quantityNumber > product.stock) {
    errors.quantity = `수량은 재고 ${product.stock}개 이하로 입력해 주세요`
  }

  if (address.trim() === '') errors.address = '배송지를 입력해 주세요'

  return errors
}

// 주문하기 화면: 입력 칸 5개(주문자명, 연락처, 상품, 수량, 배송지)와 주문 요약.
// 주문 버튼을 누르면 입력을 확인하고, 모두 맞으면 완료 toast 를 3초 보여 준 뒤 입력 칸을 비운다.
// 주문 저장은 아직 없다 (서버가 생긴 뒤에 만든다).
function Order() {
  // 입력 칸 5개. 처음은 모두 빈 칸
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [address, setAddress] = useState('')

  // 휴대폰에서 요약을 펼쳤는지 (넓은 화면에서는 항상 펼쳐 보인다)
  const [summaryOpen, setSummaryOpen] = useState(false)

  // 칸마다 빨간 안내 문구. 처음은 아무 문구도 없다
  const [errors, setErrors] = useState({})

  // 완료 toast 를 보여 주는 중인지
  const [toastVisible, setToastVisible] = useState(false)
  // 3초 타이머 번호. 다시 주문하면 이전 타이머를 지우고 새로 센다
  const toastTimer = useRef(null)

  // 화면을 떠나면 남은 타이머를 지운다
  useEffect(() => {
    return () => clearTimeout(toastTimer.current)
  }, [])

  // 입력 칸을 처음 상태로 돌린다
  function resetForm() {
    setName('')
    setPhone('')
    setProductId('')
    setQuantity('1')
    setAddress('')
    setErrors({})
  }

  // 완료 toast 를 3초 보여 주고, 사라질 때 입력 칸을 비운다
  function showDoneToast() {
    clearTimeout(toastTimer.current)
    setToastVisible(true)
    toastTimer.current = setTimeout(() => {
      setToastVisible(false)
      resetForm()
    }, 3000)
  }

  // 칸을 고치면 그 칸의 안내 문구만 지운다
  function clearError(field) {
    if (!errors[field]) return
    const next = { ...errors }
    delete next[field]
    setErrors(next)
  }

  // 주문 버튼: 입력을 확인하고, 문제가 있으면 첫 번째 칸으로 커서를 옮긴다.
  // 모두 맞으면 완료 toast 를 보여 준다 (저장은 아직 하지 않는다)
  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = validate(
      { name, phone, productId, quantity, address },
      product,
    )
    setErrors(nextErrors)

    const firstField = FIELD_ORDER.find((field) => nextErrors[field])
    if (firstField) {
      document.getElementById(FIELD_IDS[firstField]).focus()
      return
    }

    showDoneToast()
  }

  // 칸 아래 빨간 안내 문구 (문구가 없으면 아무것도 그리지 않는다)
  function renderError(field) {
    if (!errors[field]) return null
    return (
      <p id={`${FIELD_IDS[field]}-error`} className="order-error">
        {errors[field]}
      </p>
    )
  }

  // 입력 칸에 붙일 오류 표시 속성 (테두리 빨강, 화면 읽기 프로그램 안내)
  function errorProps(field) {
    const hasError = Boolean(errors[field])
    return {
      className: hasError ? 'order-input is-error' : 'order-input',
      'aria-invalid': hasError,
      'aria-describedby': hasError ? `${FIELD_IDS[field]}-error` : undefined,
    }
  }

  const product = products.find((item) => item.id === Number(productId))
  const quantityNumber = Number(quantity) || 0
  const total = product ? product.price * quantityNumber : 0

  // 요약의 - / + 버튼: 1 ~ 재고 사이에서만 바뀐다
  const canMinus = Boolean(product) && quantityNumber > 1
  const canPlus = Boolean(product) && quantityNumber < product.stock

  return (
    <main className="order">
      <div className="order-inner">
        <h1 className="order-title">주문하기</h1>

        <div className="order-layout">
          {/* 주문 요약: 넓은 화면은 오른쪽에 따라오고, 휴대폰은 맨 위 접이식 한 줄 */}
          <aside className="order-summary">
            <button
              type="button"
              className="order-summary-toggle"
              aria-expanded={summaryOpen}
              onClick={() => setSummaryOpen(!summaryOpen)}
            >
              <span>
                {product ? `${product.name} x${quantityNumber}` : '상품을 골라 주세요'}
              </span>
              <span>
                {formatWon(total)} {summaryOpen ? '▴' : '▾'}
              </span>
            </button>

            <div
              className={
                summaryOpen
                  ? 'order-summary-body is-open'
                  : 'order-summary-body'
              }
            >
              <p className="order-summary-name">
                {product ? product.name : '상품을 골라 주세요'}
              </p>
              <p className="order-summary-unit">
                {product ? formatWon(product.price) : ''}
              </p>

              <div className="order-qty">
                <button
                  type="button"
                  className="order-qty-button"
                  aria-label="수량 줄이기"
                  disabled={!canMinus}
                  onClick={() => {
                    setQuantity(String(quantityNumber - 1))
                    clearError('quantity')
                  }}
                >
                  -
                </button>
                <span className="order-qty-number" aria-live="polite">
                  {quantityNumber}
                </span>
                <button
                  type="button"
                  className="order-qty-button"
                  aria-label="수량 늘리기"
                  disabled={!canPlus}
                  onClick={() => {
                    setQuantity(String(quantityNumber + 1))
                    clearError('quantity')
                  }}
                >
                  +
                </button>
              </div>

              <p className="order-summary-total">합계 {formatWon(total)}</p>
            </div>

            {/* 주문 버튼: 넓은 화면은 요약 card 안, 휴대폰은 화면 아래 고정 */}
            <button type="submit" form="order-form" className="order-submit">
              바로 주문
              <span className="order-submit-total"> · {formatWon(total)}</span>
            </button>
          </aside>

          {/* noValidate: 브라우저 대신 우리가 만든 입력 확인(validate)을 쓴다 */}
          <form
            id="order-form"
            className="order-form"
            noValidate
            onSubmit={handleSubmit}
          >
            <div className="order-field">
              <label htmlFor="order-name" className="order-label">
                주문자명
              </label>
              <input
                id="order-name"
                {...errorProps('name')}
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  clearError('name')
                }}
              />
              {renderError('name')}
            </div>

            <div className="order-field">
              <label htmlFor="order-phone" className="order-label">
                연락처
              </label>
              <input
                id="order-phone"
                {...errorProps('phone')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="010-0000-0000"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value)
                  clearError('phone')
                }}
              />
              {renderError('phone')}
            </div>

            <div className="order-field">
              <label htmlFor="order-product" className="order-label">
                상품
              </label>
              <select
                id="order-product"
                {...errorProps('productId')}
                value={productId}
                onChange={(event) => {
                  setProductId(event.target.value)
                  clearError('productId')
                }}
              >
                <option value="">상품을 골라 주세요</option>
                {products.map((item) => (
                  <option key={item.id} value={item.id} disabled={item.stock === 0}>
                    {item.name} ({formatWon(item.price)})
                    {item.stock === 0 ? ' 품절' : ''}
                  </option>
                ))}
              </select>
              {renderError('productId')}
            </div>

            <div className="order-field">
              <label htmlFor="order-quantity" className="order-label">
                수량
              </label>
              <input
                id="order-quantity"
                {...errorProps('quantity')}
                type="number"
                inputMode="numeric"
                value={quantity}
                onChange={(event) => {
                  setQuantity(event.target.value)
                  clearError('quantity')
                }}
              />
              {renderError('quantity')}
            </div>

            <div className="order-field">
              <label htmlFor="order-address" className="order-label">
                배송지
              </label>
              <input
                id="order-address"
                {...errorProps('address')}
                type="text"
                autoComplete="street-address"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value)
                  clearError('address')
                }}
              />
              {renderError('address')}
            </div>
          </form>
        </div>
      </div>

      <Toast message="주문이 접수됐어요" visible={toastVisible} />
    </main>
  )
}

export default Order
