import { Button, Result } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import './status-page.css';

/** Seconds before the 403 page sends the visitor back to the console home. */
const REDIRECT_SECONDS = 3;

/**
 * No-permission page (#34): explains the denial, counts down, then returns
 * to `/` — the guard chain there resolves to the shell (signed in) or the
 * login bounce (signed out).
 */
export default function ForbiddenPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    if (secondsLeft <= 0) {
      navigate('/', { replace: true });
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((left) => left - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [secondsLeft, navigate]);

  return (
    // Transparent wrapper over body's colorBgLayout (§4.15): no white/light
    // flash under the Result in either scheme. The countdown subtitle rides a
    // .tnum container so per-second digits cannot shift the line.
    <div className="status-page">
      <Result
        status="403"
        title={t('forbidden.title')}
        subTitle={
          <span className="tnum">
            {`${t('forbidden.subTitle')} ${t('forbidden.countdown', {
              seconds: secondsLeft,
            })}`}
          </span>
        }
        extra={
          <Button type="primary" onClick={() => navigate('/', { replace: true })}>
            {t('forbidden.backHome')}
          </Button>
        }
      />
    </div>
  );
}
