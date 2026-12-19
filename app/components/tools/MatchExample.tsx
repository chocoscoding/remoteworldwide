export default function MatchExample() {
  return (
    <div className="rw-example">
      <div className="flex items-center gap-5 mb-7">
        <strong>72</strong>
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-secondary">Example match</span>
          <h3 className="mt-2">Product designer</h3>
        </div>
      </div>
      <ul>
        {["Design systems", "Figma", "User research", "A/B testing", "Stakeholder management"].map((skill, i) => (
          <li key={skill}>
            {skill}
            <span className={i >= 3 ? "text-orange-300" : "text-secondary"}>{i >= 3 ? "Missing" : "Found"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
