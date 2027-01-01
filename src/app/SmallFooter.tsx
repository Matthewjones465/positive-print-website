export default function SmallFooter({ note }: { note: string }) {
  return (
    <footer>
      <div className="wrap">
        <span>© {new Date().getFullYear()} Positive Print &amp; Promotion</span>
        <span>{note}</span>
      </div>
    </footer>
  );
}
