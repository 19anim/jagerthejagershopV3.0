// Picture cards to choose one season from. `options`: { value, label, art, scene } or { value, label, photo }.
const SeasonChoice = ({ name, legend, help, options, value, onChange }) => (
  <fieldset>
    <legend className="font-heading text-2xl font-bold">{legend}</legend>
    <p className="mb-4 mt-1 max-w-[72ch] text-sm text-soft">{help}</p>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer flex-col overflow-hidden rounded-[14px] border-2 border-edge bg-ink transition-colors hover:border-soft has-[:checked]:border-mainOrange has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-mainOrange"
        >
          <input type="radio" name={name} className="sr-only" checked={value === option.value} onChange={() => onChange(option.value)} />
          <span className="relative grid h-24 place-items-center overflow-hidden bg-raise" aria-hidden="true">
            {option.scene && <img className="absolute bottom-0 left-1/2 h-20 max-w-none -translate-x-1/3 opacity-60" src={option.scene} alt="" />}
            {option.photo ? <img className="absolute inset-0 size-full object-cover" src={option.photo} alt="" style={{ objectPosition: "50% 22%" }} /> : option.art ? <img className="relative h-16 w-auto" src={option.art} alt="" /> : <ion-icon name={option.icon} style={{ fontSize: 34 }}></ion-icon>}
          </span>
          <span className="flex min-h-14 items-center justify-center px-2 py-2 text-center text-sm font-semibold leading-tight">{option.label}</span>
        </label>
      ))}
    </div>
  </fieldset>
);

export default SeasonChoice;
