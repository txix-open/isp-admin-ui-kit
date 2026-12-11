import { DownloadOutlined } from '@ant-design/icons'
import { Button, message } from 'antd'
import { useState } from 'react'

import { notifyApiError } from '@utils/apiErrorNotifications'

import {
  downloadCsv,
  type CsvDownloadParams,
  type CsvDownloadType
} from '@services/downloadService'

const labels: Record<CsvDownloadType, { text: string; scope: string }> = {
  user: {
    text: 'CSV всех пользователей',
    scope:
      'Скачать CSV всех пользователей с учётом серверных фильтров и сортировки'
  },
  role: { text: 'CSV всех ролей', scope: 'Скачать CSV всех ролей' },
  session: {
    text: 'CSV всех сессий',
    scope: 'Скачать CSV всех сессий с учётом серверных фильтров и сортировки'
  },
  log: {
    text: 'CSV всех событий',
    scope: 'Скачать CSV всех событий с учётом серверных фильтров и сортировки'
  }
}

interface DownloadCsvButtonProps {
  type: CsvDownloadType
  params?: CsvDownloadParams
  disabled?: boolean
}

const DownloadCsvButton = ({
  type,
  params,
  disabled
}: DownloadCsvButtonProps) => {
  const { text, scope } = labels[type]
  const [isDownloading, setIsDownloading] = useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      await downloadCsv(type, params)
      message.success('CSV скачан')
    } catch (error) {
      notifyApiError(error, 'Не удалось скачать CSV')
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Button
      icon={<DownloadOutlined aria-hidden />}
      aria-label={scope}
      title={scope}
      data-cy={`${type}-download-csv`}
      disabled={disabled}
      loading={isDownloading}
      onClick={handleDownload}
    >
      {text}
    </Button>
  )
}

export default DownloadCsvButton
