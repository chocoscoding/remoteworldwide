// Keep Snow's native link/keyboard, upload and formatting handlers available
// to BlockTools. The visible controls are rendered by React.
export const quillToolbarOptions = [
  ["link", "image", "video", "clean"],
  [{ list: "check" }, { indent: "-1" }, { indent: "+1" }],
];
