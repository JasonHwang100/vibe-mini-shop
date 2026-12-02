import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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

// 연락처 가운데 4자리를 가린다: 010-1234-5678 -> 010-****-5678
function maskPhone(phone) {
  return phone.replace(/^(\d{3})-\d{4}-(\d{4})$/, '$1-****-$2')
}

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
// 주문 버튼을 누르면 입력을 확인하고, 모두 맞으면 완료 toast 를 3초 보여 주고
// 입력 칸 대신 주문 내용 요약을 보여 준다.
// 주문 저장은 아직 없다 (서버가 생긴 뒤에 만든다). 그래서 새로고침하면 다시 빈 입력 칸이 된다.
function Order() {
  const navigate = useNavigate()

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

  // 접수된 주문 내용. 있으면 입력 칸 대신 요약을 보여 준다 (저장하지 않으므로 새로고침하면 사라진다)
  const [placedOrder, setPlacedOrder] = useState(null)
  // 요약 제목: 요약이 나타나면 커서를 여기로 옮겨 화면 읽기 프로그램이 읽게 한다
  const doneTitleRef = useRef(null)

  useEffect(() => {
    if (placedOrder) {
      window.scrollTo(0, 0)
      doneTitleRef.current.focus()
    }
  }, [placedOrder])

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

  // 완료 toast 를 3초 보여 준다
  function showDoneToast() {
    clearTimeout(toastTimer.current)
    setToastVisible(true)
    toastTimer.current = setTimeout(() => {
      setToastVisible(false)
    }, 3000)
  }

  // '계속 둘러보기': 메인 화면으로 가서 상품 목록 위치로 내려간다
  function goToProductList() {
    navigate('/')
    // 메인 화면이 그려진 뒤에 상품 목록을 찾는다
    setTimeout(() => {
      const target = document.getElementById('product-list')
      if (target) target.scrollIntoView({ behavior: 'smooth' })
    }, 0)
  }

  // '새로 주문하기': 요약을 닫고 빈 입력 칸으로 돌아간다 (입력 칸은 접수 때 이미 비웠다)
  function startNewOrder() {
    setPlacedOrder(null)
    window.scrollTo(0, 0)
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

    // 주문 내용을 요약용으로 따로 적어 두고, 입력 칸은 비운다
    setPlacedOrder({
      name: name.trim(),
      phone: maskPhone(phone.trim()),
      productName: product.name,
      quantity: quantityNumber,
      total,
      address: address.trim(),
    })
    resetForm()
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

  // 접수된 뒤: 입력 칸, 오른쪽 요약 card, 휴대폰 아래 고정 막대 대신 주문 내용 요약과 버튼 2개
  if (placedOrder) {
    return (
      <main className="order">
        <div className="order-inner">
          <section className="order-done" aria-labelledby="order-done-title">
            <h1
              id="order-done-title"
              className="order-title"
              tabIndex={-1}
              ref={doneTitleRef}
            >
              주문이 접수됐어요
            </h1>

            <dl className="order-done-list">
              <div className="order-done-row">
                <dt>주문자명</dt>
                <dd>{placedOrder.name}</dd>
              </div>
              <div className="order-done-row">
                <dt>연락처</dt>
                <dd>{placedOrder.phone}</dd>
              </div>
              <div className="order-done-row">
                <dt>상품</dt>
                <dd>{placedOrder.productName}</dd>
              </div>
              <div className="order-done-row">
                <dt>수량</dt>
                <dd>{placedOrder.quantity}개</dd>
              </div>
              <div className="order-done-row">
                <dt>합계</dt>
                <dd className="order-done-total">{formatWon(placedOrder.total)}</dd>
              </div>
              <div className="order-done-row">
                <dt>배송지</dt>
                <dd>{placedOrder.address}</dd>
              </div>
            </dl>

            <div className="order-done-actions">
              <button
                type="button"
                className="order-done-browse"
                onClick={goToProductList}
              >
                계속 둘러보기
              </button>
              <button
                type="button"
                className="order-submit"
                onClick={startNewOrder}
              >
                새로 주문하기
              </button>
            </div>
          </section>
        </div>

        <Toast message="주문이 접수됐어요" visible={toastVisible} />
      </main>
    )
  }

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

            {/* 주문 버튼: 넓은 화면은 요약 card 안,
                휴대폰은 화면 폭 전체 막대(왼쪽 합계, 오른쪽 버튼)로 아래 고정 */}
            <div className="order-bar">
              <p className="order-bar-total">합계 {formatWon(total)}</p>
              <button type="submit" form="order-form" className="order-submit">
                <span className="order-submit-label-wide">바로 주문</span>
                <span className="order-submit-label-mobile">주문하기</span>
              </button>
            </div>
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
                  // 상품을 바꾸면 수량은 다시 1부터 (재고가 다른 상품이라 넘칠 수 있어서)
                  setProductId(event.target.value)
                  setQuantity('1')
                  const next = { ...errors }
                  delete next.productId
                  delete next.quantity
                  setErrors(next)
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

            {/* 수량: 상세 modal 과 같은 모양의 - / + 버튼. 상품을 고르기 전에는 둘 다 비활성 */}
            <div className="order-field">
              <span id="order-quantity-label" className="order-label">
                수량
              </span>
              <div
                id="order-quantity"
                className="order-qty-field"
                role="group"
                aria-labelledby="order-quantity-label"
                aria-describedby={errors.quantity ? 'order-quantity-error' : undefined}
                tabIndex={-1}
              >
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
              <p className="order-qty-total">합계 {formatWon(total)}</p>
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
