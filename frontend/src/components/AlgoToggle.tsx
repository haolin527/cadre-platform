import React, { useState } from 'react'

interface Props {
  children: React.ReactNode
}

const AlgoToggle: React.FC<Props> = ({ children }) => {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <div className="algo-toggle" onClick={() => setOpen(!open)}>
        {open ? '📖 收起算法' : '📖 算法说明'}
      </div>
      <div className={`algo-content${open ? ' open' : ''}`}>{children}</div>
    </div>
  )
}

export default AlgoToggle
