import '../styles/Header.css'

// 메뉴 화면이 아직 없으므로, 링크 대신 버튼으로 두어 눌러도 이동하지 않게 한다.
const menuItems = ['상품 목록', '주문하기', '관리자']

function Header() {
  return (
    <header className="header">
      <div className="header-logo">미니 쇼핑몰</div>
      <nav className="header-nav">
        <ul className="header-menu">
          {menuItems.map((item) => (
            <li key={item}>
              <button type="button" className="header-menu-button">
                {item}
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

export default Header
