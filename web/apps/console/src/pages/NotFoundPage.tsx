import { Button, Result } from 'antd';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import './status-page.css';

/** Unknown routes (#34): antd Result 404 with a way back to the console. */
export default function NotFoundPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    // Transparent wrapper over body's colorBgLayout (§4.15): no white/light
    // flash under the Result in either scheme.
    <div className="status-page">
      <Result
        status="404"
        title={t('notFound.title')}
        subTitle={t('notFound.subTitle')}
        extra={
          <Button type="primary" onClick={() => navigate('/')}>
            {t('notFound.backHome')}
          </Button>
        }
      />
    </div>
  );
}
