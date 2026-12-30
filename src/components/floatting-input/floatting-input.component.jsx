import { useId } from "react";

const FloattingInput = ({ inputOption, labelName, rightAction }) => {
  const id = useId();
  return (
    <div className="flex w-full flex-col gap-2 text-left">
      <label htmlFor={id} className="text-sm font-medium text-soft">{labelName}</label>
      <div className="relative">
        <input id={id} className={`field w-full ${rightAction ? "pr-14" : ""}`} {...inputOption} />
        {rightAction && <div className="absolute right-2 top-1/2 -translate-y-1/2">{rightAction}</div>}
      </div>
    </div>
  );
};

export default FloattingInput;
