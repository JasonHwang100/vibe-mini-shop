import '../styles/Toast.css'

// 화면 아래에 잠깐 뜨는 안내(toast).
// 보이고 숨기는 시간은 이 부품을 쓰는 화면이 정한다.
// 안내 칸(role="status")은 항상 두고 글자만 넣었다 뺀다: 화면 읽기 프로그램이 문구를 읽어 준다
function Toast({ message, visible }) {
  return (
    <div className="toast-area" role="status" aria-live="polite">
      {visible && <p className="toast">{message}</p>}
    </div>
  )
}

export default Toast
