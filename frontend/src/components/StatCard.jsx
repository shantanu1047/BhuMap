import { Icon } from './Icons';
import './StatCard.css';

export function StatCard({
  title,
  value,
  subtitle,
  trend,
  trendType = 'neutral',
  iconName,
  accentTone = 'blue',
}) {
  return (
    <article className={`stat-card stat-card--${accentTone}`}>
      <div className="stat-card-header">
        <span className="stat-card-title">{title}</span>
        <div className={`stat-card-icon stat-card-icon--${accentTone}`}>
          <Icon name={iconName} size={18} />
        </div>
      </div>

      <div className="stat-card-value">{value}</div>

      <div className="stat-card-footer">
        <span className="stat-card-subtitle">{subtitle}</span>
        {trend && (
          <span className={`stat-card-trend stat-card-trend--${trendType}`}>
            {trend}
          </span>
        )}
      </div>
    </article>
  );
}
