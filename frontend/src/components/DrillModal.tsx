import React from 'react'
import { Modal, Descriptions, Empty } from 'antd'

interface Props {
  open: boolean
  title: string
  data: { label: string; value: string | number }[]
  onClose: () => void
}

const DrillModal: React.FC<Props> = ({ open, title, data, onClose }) => (
  <Modal
    open={open}
    title={<span style={{ color: '#002B5C', fontWeight: 700 }}>{title}</span>}
    onCancel={onClose}
    footer={null}
    width={520}
    className="ask-modal"
  >
    {data.length > 0 ? (
      <Descriptions column={1} size="small" bordered>
        {data.map((d, i) => (
          <Descriptions.Item key={i} label={<strong>{d.label}</strong>}>
            {d.value}
          </Descriptions.Item>
        ))}
      </Descriptions>
    ) : (
      <Empty description="暂无详细数据" />
    )}
  </Modal>
)

export default DrillModal
