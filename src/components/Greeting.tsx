import style from './Greeting.module.css';
import classnames from 'classnames';

interface GreetingProps {
  name: string;
}

const Greeting = ({ name }: GreetingProps) => {
  const classDiv = classnames(
    style.greeting
  );
  return (
    <div className={classDiv}>
      <div>
        {`Hello ${name} `}
      </div>
    </div>
  )
};

export default Greeting;
