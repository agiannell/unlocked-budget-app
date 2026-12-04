import { Link } from 'react-router';
import logo from '../../img/logo-stacked-color.svg'
import './SignInHeader.css';

const SignInHeader = () => {
    return (
        <header className='sign-in-header'>
            <Link to='/'><img src={ logo } alt='logo' /></Link>
        </header>
    )
}

export default SignInHeader;