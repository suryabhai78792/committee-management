export const reviewOrigin='https://committee-review.onrender.com';

export function isLocalReview(environment,origin){
    return environment==='review' && origin==='https://localhost';
}
