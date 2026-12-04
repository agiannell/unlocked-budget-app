const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3'),
      { getSignedUrl } = require('@aws-sdk/s3-request-presigner'),
      { S3_BUCKET, AMAZON_ACCESS_KEY_ID, AMAZON_SECRET_ACCESS_KEY } = process.env;

const s3 = new S3Client({
    region: 'us-west-1',
    credentials: {
        accessKeyId: AMAZON_ACCESS_KEY_ID,
        secretAccessKey: AMAZON_SECRET_ACCESS_KEY
    },
    requestChecksumCalculation: 'WHEN_REQUIRED'
});

module.exports = {
    updateUserInfo: (req, res) => {
        const { firstName, lastName, userEmail } = req.body,
              { user_id } = req.params,
              db = req.app.get('db');

        db.users.update_user_info(user_id, firstName, lastName, userEmail)
            .then(user => {
                res.status(200).send(user[0])
            })
            .catch(err => res.status(500).send(err))
    },
    getSignedUrl: async (req, res) => {
        const fileName = req.query['file-name'],
              fileType = req.query['file-type'],
              putCommand = new PutObjectCommand({
                  Bucket: S3_BUCKET,
                  Key: fileName,
                  ContentType: fileType,
                  ACL: 'public-read'
              });

        try {
            const signedRequest = await getSignedUrl(s3, putCommand, { expiresIn: 60 });
            res.send({
                signedRequest,
                url: `https://${ S3_BUCKET }.s3.amazonaws.com/${ fileName }`
            });
        } catch(err) {
            console.log(err);
            res.sendStatus(500);
        }
    },
    updateProfilePic: (req, res) => {
        const { profile_pic } = req.body,
              { user_id } = req.params,
              db = req.app.get('db');

        db.users.update_profile_pic(user_id, profile_pic)
            .then(user => {
                res.status(200).send(user[0])
            })
            .catch(err => res.status(500).send(err))
    }   
}