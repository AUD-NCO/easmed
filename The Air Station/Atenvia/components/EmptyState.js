// Empty state: a large brand-blue Carbon icon and a short title ("No reports yet"). Keep it to that.
// Fills the space it's given and centres its content.
export default function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="at-empty">
      {Icon && <Icon size={48} className="at-empty-icon" aria-hidden="true" />}
      <h3 className="at-heading">{title}</h3>
      {children && <p className="at-body at-empty-text">{children}</p>}
    </div>
  );
}
