import { Link, useNavigate } from 'react-router';
import './GivingIntro.css'

const GivingIntro = () => {
    const navigate = useNavigate();

    return (
        <section className='intro'>
            <section className='intro-content'>
                <h1>Giving</h1>
                <p>Giving is a very important piece to your budget. It will help you to stay grounded knowing you are supporting a cause that's dear to you.</p>
                <Link to='/welcome/giving-entry'><button className='continue'>Continue</button></Link>
                <div className='go-back' onClick={ () => navigate(-1) }>&#60; Back</div>
            </section>
        </section>
    )
}

export default GivingIntro;